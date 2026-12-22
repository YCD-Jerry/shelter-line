// The hill and the launch (beats 366 to 396.2, bars 92-99): the last thing her father does, and the height of the song.
//
// It is one place, not two. The line runs along a narrow ridge, high over a city at the edge of a bay. The planet
// fills the sky ahead, and the bay carries its picture, so even the everyday camera, which looks down, sees it. On
// every tap a ship lifts off from the city, and the lights of the streets round it go out: they are leaving. The ridge
// ends in a cape; a long bridge goes on over the water, over the planet's reflection, toward one lit tower out in the
// bay. The bridge's lamps come on ahead of the line, a pair on every beat. Then the pillar of light goes up, wide at
// its foot as in the film, and a wave of light runs out over the sea and under the bridge.
//
// All that is far (sky, sea, streets, houses) is drawn by three shaders that share one sky (SKY below); what is near
// is ordinary geometry with the film's finish on it (look.js).
// world.js calls launchBuild(ctx) in finaleSet, launchUpdate(...) every frame, launchTap(...) on taps, and makeLily /
// makeDeckLamp for the corners.
import * as THREE from 'three';
import * as PL from './plants.js';
import { setWind } from './look.js';
import { distToPath, beatNear, posAt } from './path.js';
import { tween } from '../engine/tween.js';
import { crackGeo, rockFinish, rockTex, rockNormals } from './zone_canyon.js';
import { townBuild, wheelBuild, townUpdate } from './zone_city.js';   // the city below
import { held, known } from './rewind.js';

const Q = Math.SQRT1_2, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sm = (a, b, v) => { const k = cl((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const BAY = 17;                 // the water lies this far under the line
const OX = 1320, OZ = 1415;            // the middle of the place; s runs ahead (+x +z), l to the left (+x -z)
export const PAD = { x: 1376, z: 1532 };   // the tower the pod goes up from
const CAPE = 383.4;                    // the ridge ends here, the bridge begins
const toS = (x, z) => (x - OX) * Q + (z - OZ) * Q, toL = (x, z) => (x - OX) * Q - (z - OZ) * Q;

// ---------------------------------------------------------------- noise shared by the shaders, and the one sky
const NOISE = /* glsl */`
  float sq(float x) { return x * x; }                                   // (pow() of a negative number is undefined: black blocks on some cards)
  float h1(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
  float fb3(vec2 p) { return 0.55 * n1(p) + 0.29 * n1(p * 2.07 + 7.1) + 0.16 * n1(p * 4.3 - 3.7); }
  float fb2(vec2 p) { return 0.66 * n1(p) + 0.34 * n1(p * 2.13 + 5.3); }`;
// uPD: where the planet's middle is; uPR: its half width (tangent); uNight 0..1: the blue hour after the hill; uPil: the
// pillar's light; uPA: its bearing from here
const SKY = /* glsl */`
  uniform vec3 uPD, uPA; uniform float uPR, uT, uNight, uPil;
  vec3 planet(vec2 q, float r) {
    float z = sqrt(max(1.0 - r * r, 0.0)); vec3 n = vec3(q, z), ax = normalize(vec3(0.42, 0.88, 0.2));
    float la = dot(n, ax); vec3 e1 = normalize(cross(ax, vec3(0.0, 0.0, 1.0))), e2 = cross(ax, e1); vec2 lo = vec2(dot(n, e1), dot(n, e2)) * 1.25;            // (round the axis; not an angle: an angle has a seam)
    float w = fb2(vec2(lo.x * 1.9 + uT * 0.006, la * 4.0 + lo.y * 1.1)), w2 = fb2(vec2(lo.x * 3.4 - uT * 0.004 + w * 1.4, la * 13.0 + lo.y * 1.7 + w * 2.6));
    float st = n1(vec2(lo.x * 5.0 + w2 * 2.2 + uT * 0.01, la * 34.0 + lo.y * 2.0 + w * 7.0));                 // long streaks of cloud, drawn out along the bands
    float v = 0.5 + 0.5 * sin(la * 15.0 + w * 5.5); v = clamp(v * 0.5 + w2 * 0.42 + (st - 0.5) * 0.42, 0.0, 1.0);
    vec3 c = mix(vec3(0.035, 0.012, 0.055), vec3(0.20, 0.022, 0.075), smoothstep(0.12, 0.42, v));
    c = mix(c, vec3(0.62, 0.085, 0.15), smoothstep(0.38, 0.66, v)); c = mix(c, vec3(1.0, 0.46, 0.44), smoothstep(0.66, 0.9, v));
    vec2 so = vec2(0.16, -0.62); float sd = length((q - so) * vec2(1.0, 1.9)); c = mix(c, vec3(0.95, 0.40, 0.36), smoothstep(0.16, 0.05, abs(sd - 0.13)) * 0.45);   // one old storm
    float lit = clamp(dot(n, normalize(vec3(-0.35, -0.42, 0.72))), 0.0, 1.0);
    c *= 0.35 + 1.0 * lit; c = mix(c, vec3(0.13, 0.12, 0.30), smoothstep(0.55, 1.0, r) * 0.5);   // its limb goes off into blue haze
    return c + vec3(0.55, 0.42, 0.75) * pow(r, 14.0) * 0.55; }
  vec3 skyCol(vec3 d, float detail) {
    float e = max(d.y, 0.0), az = atan(d.z, d.x);
    vec3 top = mix(vec3(0.045, 0.045, 0.17), vec3(0.008, 0.02, 0.07), uNight), mid = mix(vec3(0.20, 0.13, 0.34), vec3(0.03, 0.055, 0.15), uNight), low = mix(vec3(0.62, 0.26, 0.40), vec3(0.09, 0.12, 0.26), uNight);
    vec3 c = mix(low, mid, smoothstep(0.02, 0.22, e)); c = mix(c, top, smoothstep(0.16, 0.75, e));
    c += mix(vec3(0.62, 0.74, 1.0), vec3(0.16, 0.30, 0.46), uNight) * exp(-e * 30.0) * 0.62;      // the pale line of light all round the world's edge (the film)
    float ca = dot(d, uPD); vec3 rt = normalize(cross(uPD, vec3(0.0, 1.0, 0.0))), up = cross(rt, uPD);
    if (ca > 0.02) { vec2 q = vec2(dot(d, rt), dot(d, up)) / (ca * uPR); float r = length(q);
      c += mix(vec3(0.75, 0.16, 0.22), vec3(0.22, 0.08, 0.22), uNight) * exp(-max(r - 1.0, 0.0) * 5.0) * 0.55;
      if (r < 1.0) c = mix(c, planet(q, r) * mix(1.5, 0.75, uNight), smoothstep(1.0, 0.988, r)); }
    if (detail > 0.0) {                                                                          // long dark clouds low over the bay, lit along their lower edges
      vec2 p = vec2(az * 3.2 + uT * 0.004, e * 11.0); float cd = fb3(p + 0.7 * fb2(p * 1.7)), k = smoothstep(0.50, 0.68, cd) * smoothstep(0.03, 0.10, e) * (1.0 - smoothstep(0.35, 0.8, e));
      vec3 cc = mix(vec3(0.085, 0.07, 0.17), vec3(0.018, 0.035, 0.08), uNight); cc += mix(vec3(0.72, 0.24, 0.32), vec3(0.05, 0.10, 0.17), uNight) * smoothstep(0.68, 0.52, cd) * 0.9;
      float pr = length(vec2(dot(d, rt), dot(d, up)) / (max(ca, 0.05) * uPR)); c = mix(c, cc, k * detail * mix(0.42, 0.86, smoothstep(0.85, 1.1, pr))); }      // (thin where the planet stands behind them)
    float az2 = max(dot(normalize(d.xz + 1e-5), uPA.xz), 0.0); c += vec3(0.16, 0.85, 0.66) * uPil * (pow(az2, 60.0) * 0.9 + pow(az2, 8.0) * 0.22) * exp(-e * 0.9);
    return c; }`;

const U = {
  uT: { value: 0 }, uB: { value: 0 }, uNight: { value: 0 }, uPil: { value: 0 }, uPR: { value: 0.8 }, uPilR: { value: 2 }, uWave: { value: -1 }, uCharge: { value: 0 },
  uPD: { value: new THREE.Vector3(0.62, 0.45, 0.64).normalize() }, uPA: { value: new THREE.Vector3(1, 0, 0) }, uPC: { value: new THREE.Vector3(PAD.x, 0, PAD.z) },
  uShip: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uSite: { value: Array.from({ length: 14 }, () => new THREE.Vector3(1e5, 1e5, 1e9)) },
  uTap: { value: new THREE.Vector4(0, 0, -99, 0) }, uK: { value: 1 },
};
const skyU = () => ({ uT: U.uT, uB: U.uB, uNight: U.uNight, uPil: U.uPil, uPR: U.uPR, uPD: U.uPD, uPA: U.uPA });

// ---------------------------------------------------------------- the lie of the land (the same sums in both languages)
const coast = (x, z) => { const s = toS(x, z); return toL(x, z) - (16 + 13 * Math.sin(s * 0.043 + 0.8) + 6 * Math.sin(s * 0.117) + Math.max(0, s - 95) * 0.42); };   // > 0: the city
const COAST = /* glsl */`
  float coast(vec2 p) { float s = (p.x - ${OX}.0) * ${Q} + (p.y - ${OZ}.0) * ${Q}, l = (p.x - ${OX}.0) * ${Q} - (p.y - ${OZ}.0) * ${Q};
    return l - (16.0 + 13.0 * sin(s * 0.043 + 0.8) + 6.0 * sin(s * 0.117) + max(0.0, s - 95.0) * 0.42); }`;
const hn = (x, z) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, H = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (H(i, j) * (1 - u) + H(i + 1, j) * u) * (1 - v) + (H(i, j + 1) * (1 - u) + H(i + 1, j + 1) * u) * v; };
let PTS = null;
const ridgeD = (x, z) => distToPath(PTS, x, z, 352, CAPE);
// the ridge: level by the way, then falling off, first turf, then broken rock, to the shore
function ridgeH(x, z) {
  const d = ridgeD(x, z), n = hn(x * 0.11, z * 0.11), n2 = hn(x * 0.31 + 9, z * 0.31 + 4), W = 5.0 + 5.5 * n;
  const br = z > 1424 ? distToPath(PTS, x, z, 382.2, 398) : 9, dn = br < 5 ? -0.5 * sm(5, 3.6, br) * sm(1427, 1430, z) : 0;      // (it makes room for the bridge's deck)
  if (d < 1.6) return dn;
  const out = Math.max(0, d - W), k = out / 25;
  let y = 0.28 * (n2 - 0.35) * sm(1.6, 4, d) - (BAY + 3) * (1 - Math.exp(-2.6 * k - 1.6 * k * k)) * (0.86 + 0.28 * hn(x * 0.06 + 3, z * 0.06));
  const led = Math.sin(y * 1.15 + n2 * 3.0) * 0.5; if (out > 1.5) y += led * Math.min(1, (out - 1.5) * 0.4);       // ledges
  return br < 5 ? Math.min(y, 0.2 * (1 - sm(5, 3.6, br))) + dn : y;
}

// ---------------------------------------------------------------- the bay and the streets: one sheet, water or city
function bayMat() {
  return new THREE.ShaderMaterial({ fog: false, clipping: true, transparent: true,       // (it fades in under the hangar's floor rather than coming with the front)
    uniforms: { ...skyU(), uK: U.uK, uPC: U.uPC, uPilR: U.uPilR, uWave: U.uWave, uCharge: U.uCharge, uShip: U.uShip, uSite: U.uSite, uTap: U.uTap },
    vertexShader: `#include <clipping_planes_pars_vertex>
      varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader: `#include <clipping_planes_pars_fragment>
      ${NOISE} ${SKY} ${COAST}
      uniform vec3 uPC, uSite[14]; uniform vec4 uShip[6], uTap; uniform float uK, uB, uPilR, uWave, uCharge; varying vec3 vW;
      void main() {
        #include <clipping_planes_fragment>
        vec3 V = normalize(vW - cameraPosition); float dist = length(vW - cameraPosition), px = dist * 0.0014 / max(-V.y, 0.08);
        float co = coast(vW.xz); vec3 col;
        vec2 dp = vW.xz - uPC.xz; float dr = length(dp);
        vec3 ship = vec3(0.0); float shipL = 0.0;
        for (int i = 0; i < 6; i++) { float ts = uT - uShip[i].z; if (ts < 0.0 || ts > 9.0) continue; vec2 q = vW.xz - uShip[i].xy; float g = exp(-dot(q, q) / (90.0 + 260.0 * ts)) * exp(-ts * 0.55); shipL += g; }
        ship = vec3(1.0, 0.56, 0.34) * shipL;
        float wv = uWave > 0.0 ? exp(-sq((dr - uWave) / 5.0)) * exp(-uWave * 0.006) : 0.0;           // the wave of light the pillar sends out
        if (co < 0.0) {                                                                                    // water: it carries the sky
          vec2 p = vW.xz; float calm = 1.0 - smoothstep(40.0, 330.0, dist) * 0.55;
          vec2 nr = (vec2(n1(p * 0.55 + uT * 0.22), n1(p.yx * 0.55 - uT * 0.19)) - 0.5) * 0.034 + (vec2(n1(p * vec2(1.7, 1.3) - uT * 0.5), n1(p.yx * 1.6 + uT * 0.45)) - 0.5) * 0.016;
          nr *= calm; vec2 rd = dr > 0.01 ? dp / dr : vec2(0.0);
          nr += rd * wv * 0.35 * sin((dr - uWave) * 1.1);
          nr -= rd * uCharge * 0.05 * sin(dr * 0.9 + uT * 9.0) * exp(-dr * 0.03);                            // before it: rings running in toward the tower
          vec2 td = p - uTap.xy; float tl = length(td), ta = uT - uTap.z, tr = exp(-sq(tl - ta * 9.0) * 0.5) * exp(-ta * 1.4) * step(0.0, ta); nr += (tl > 0.01 ? td / tl : vec2(0.0)) * tr * 0.16;
          vec3 R = reflect(V, normalize(vec3(nr.x, 1.0, nr.y))); R.y = abs(R.y) + 0.004;
          float fr = 0.62 + 0.38 * pow(1.0 - max(-V.y, 0.0), 3.0);
          col = skyCol(normalize(R), 0.0) * fr + mix(vec3(0.006, 0.012, 0.04), vec3(0.0, 0.014, 0.03), uNight);
          vec2 rh = normalize(R.xz + 1e-5), tc = uPC.xz - p; float al = dot(tc, rh), pe = abs(tc.x * rh.y - tc.y * rh.x);
          float strk = al > 0.0 ? 1.0 / (1.0 + sq(pe / (uPilR * 0.9 + 0.012 * al))) : 0.0;
          col += vec3(0.42, 1.0, 0.82) * strk * uPil * 1.5;                                                 // the pillar stands in it as a long streak
          for (int i = 0; i < 6; i++) { float ts = uT - uShip[i].z; if (ts < 0.0 || ts > 7.0) continue; vec2 q = uShip[i].xy - p; float a2 = dot(q, rh), pp = abs(q.x * rh.y - q.y * rh.x); if (a2 > 0.0) col += vec3(1.0, 0.62, 0.42) * 0.5 * exp(-ts * 0.45) / (1.0 + sq(pp / (0.7 + 0.01 * a2))); }
          float gl = pow(n1(p * vec2(1.9, 2.3) + uT * vec2(0.7, -0.6)) * n1(p * vec2(3.7, 3.1) - uT * vec2(0.5, 0.8)), 5.0) * 2.2; col += (mix(vec3(0.95, 0.42, 0.46), vec3(0.3, 0.6, 0.8), uNight) + vec3(0.3, 1.0, 0.8) * uPil * 2.0) * gl * 0.5 * calm;
          float qy = smoothstep(-7.0, 0.0, co); col = mix(col, col * 0.7 + vec3(0.30, 0.15, 0.07) * (0.5 + 0.5 * n1(p * 0.8)) * (1.0 - uNight * 0.7), qy * 0.7);   // the town's own light along the shore
          col += ship * 0.35;
        } else {                                                                                            // the streets
          float ca = 0.94, sa = 0.342; vec2 g = mat2(ca, -sa, sa, ca) * vW.xz, c = floor(g / 9.0), f = fract(g / 9.0) * 9.0;
          float onB = 1e9, nd = 1e9; for (int i = 0; i < 14; i++) { float dd = distance(vW.xz, uSite[i].xy); if (dd < nd) { nd = dd; onB = uSite[i].z + dd * 0.012 + smoothstep(15.0, 27.0, dd) * 14.0; } }
          float keep = step(0.86, h1(c + 3.3)), lit = max(1.0 - smoothstep(0.0, 0.7, uB - onB - h1(c) * 0.5), keep * 0.75);
          float rx = min(f.x, 9.0 - f.x), ry = min(f.y, 9.0 - f.y), rd = min(rx, ry), aa = max(px, 0.04), road = 1.0 - smoothstep(0.92 - aa, 0.92 + aa, rd), walk = (1.0 - smoothstep(1.26 - aa, 1.26 + aa, rd)) * (1.0 - road), near1 = 1.0 - smoothstep(0.10, 0.34, px), main = step(0.82, h1(vec2(c.x, 7.0))) * step(rx, 1.2);
          vec3 amb = mix(vec3(0.115, 0.075, 0.150), vec3(0.030, 0.042, 0.090), uNight);
          col = amb * (0.62 + 0.36 * n1(g * 0.9) + 0.16 * step(0.5, h1(floor(g / 1.5))) * near1);                  // the lots: paving and earth
          col = mix(col, amb * vec3(0.50, 0.52, 0.62) * (0.9 + 0.2 * n1(g * 3.0)), road); col = mix(col, amb * 1.35, walk);      // asphalt, pavements
          float ln = step(abs(rx < ry ? rx : ry), 0.05) * step(0.5, fract((rx < ry ? g.y : g.x) * 0.9)) * step(1.7, max(rx, ry));                   // the line down the middle
          float zb = step(0.95, max(rx, ry)) * step(max(rx, ry), 1.55) * step(rd, 0.8) * step(0.5, fract((rx < ry ? g.x : g.y) * 3.2)); col += amb * 2.2 * (ln + zb) * near1;     // crossings
          vec2 lp = vec2(rx - 1.05, mod(g.y, 4.5) - 2.25), lq = vec2(mod(g.x, 4.5) - 2.25, ry - 1.05); float far2 = smoothstep(90.0, 260.0, dist), w2 = px * px * 2.0;
          float d1 = dot(lp, lp), d2 = dot(lq, lq), lamp = 0.30 * exp(-d1 / (0.9 + w2)) + 0.30 * exp(-d2 / (0.9 + w2)) + 1.2 * (exp(-d1 / (0.02 + w2)) + exp(-d2 / (0.02 + w2)));
          vec3 lc = mix(vec3(1.0, 0.50, 0.17), vec3(1.0, 0.74, 0.44), h1(c + 1.7));
          float cs = rx < ry ? g.y : g.x, cd = rx < ry ? (f.x < 4.5 ? 1.0 : -1.0) : (f.y < 4.5 ? 1.0 : -1.0), cid = h1(vec2(rx < ry ? floor(g.x / 9.0 + 0.5) : floor(g.y / 9.0 + 0.5), cd * 3.0 + (rx < ry ? 0.0 : 9.0))), cq = cs * 0.16 - cd * uT * (0.55 + 0.35 * cid) + cid * 7.0, car = step(0.55, h1(vec2(floor(cq), cid * 99.0))) * step(abs(fract(cq) - 0.5), 0.10) * step(abs(rd - 0.42), 0.17) * road;
          col += (cd > 0.0 ? vec3(1.0, 0.92, 0.72) : vec3(1.0, 0.10, 0.06)) * car * 1.3 * near1;                    // cars: white coming, red going
          col += lc * lit * (road * 0.10 + walk * 0.14 + lamp * mix(1.0, 0.7, far2) + main * 0.12 + mix(0.02, 0.11, far2));
          col += ship * vec3(0.9, 0.7, 0.6) * 0.55 + vec3(0.10, 0.03, 0.05) * (1.0 - uNight) * 0.35;
        }
        col += vec3(0.30, 1.0, 0.80) * uPil * (1.5 * exp(-max(dr - uPilR * 2.0, 0.0) / (6.0 + uPilR * 2.2)) + 0.10 * exp(-dr / 90.0));    // the light lying on the sea round its foot
        col += vec3(0.62, 1.0, 0.92) * wv * 1.5 + vec3(0.2, 0.75, 0.62) * uPil * exp(-sq((dr - uWave * 0.72) / 9.0)) * 0.35 * step(0.0, uWave);
        col += vec3(0.25, 0.9, 0.75) * uCharge * exp(-dr / 14.0) * 0.6;
        vec3 hz = skyCol(normalize(vec3(V.x, 0.012, V.z)), 0.0); col = mix(col, hz, smoothstep(170.0, 540.0, dist) * 0.92);      // off into the air
        gl_FragColor = vec4(col, uK); }` });
}
function domeMat() {
  return new THREE.ShaderMaterial({ fog: false, side: THREE.BackSide, depthWrite: false, transparent: true, uniforms: { ...skyU(), uK: U.uK },
    vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${NOISE} ${SKY} uniform float uK; varying vec3 vD;
      void main() { vec3 d = normalize(vD), c = skyCol(normalize(vec3(d.x, max(d.y, 0.004), d.z)), 1.0); float az = atan(d.z, d.x);
        float st = step(0.9972, h1(floor(vec2(az * 260.0, d.y * 330.0)))) * smoothstep(0.1, 0.3, d.y); c += vec3(0.8, 0.85, 1.0) * st * (0.25 + 0.75 * uNight) * 0.7 * step(dot(d, uPD), cos(atan(uPR)));
        // the hills across the bay, two ranges, their feet in the pale mist that lies along the water
        vec3 hz = skyCol(normalize(vec3(d.x, 0.012, d.z)), 0.0);
        for (int k = 0; k < 2; k++) { float fk = float(k), m = 0.010 + (0.075 - 0.045 * fk) * fb3(vec2(az * (6.0 + fk * 7.0) + fk * 9.0, 1.0)), on = smoothstep(m + 0.0014, m - 0.0014, d.y);
          vec3 mc = mix(mix(vec3(0.17, 0.15, 0.33), vec3(0.07, 0.06, 0.17), fk), mix(vec3(0.04, 0.08, 0.15), vec3(0.012, 0.03, 0.065), fk), uNight) + vec3(0.02, 0.14, 0.11) * uPil; c = mix(c, mix(hz, mc, smoothstep(-0.012, 0.022, d.y)), on); }
        c = mix(c, hz, smoothstep(0.0, -0.02, d.y));
        gl_FragColor = vec4(c, uK); }` });
}

// the ridge's ground: turf in patches of moss, straw and bare earth, small leaves and stones in it; on the steep, beds of rock with dark joints
function ridgeMat() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }); m.defines = { ...m.defines, LOOK_ROCK: 1 };
  m.onBeforeCompile = (sh) => { sh.uniforms.uPil = U.uPil; sh.uniforms.uRockT = { value: rockTex() }; sh.uniforms.uRockN = { value: rockNormals() };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp, vRn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = position; vRn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRp, vRn; uniform sampler2D uRockT, uRockN;\n${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      { float st = smoothstep(0.86, 0.66, normalize(vRn).y), a = fb3(vRp.xz * 0.42), b = fb3(vRp.xz * 1.7 + 9.0), f = n1(vRp.xz * 9.0) * n1(vRp.xz * 17.0 + 3.0);
        vec3 moss = vec3(0.075, 0.125, 0.105), straw = vec3(0.27, 0.22, 0.17), earth = vec3(0.115, 0.085, 0.11), g = mix(moss, straw, smoothstep(0.42, 0.66, a)); g = mix(g, earth, smoothstep(0.56, 0.7, b) * 0.75);
        g *= 0.72 + 0.6 * b; g += vec3(0.24, 0.18, 0.14) * smoothstep(0.42, 0.62, f) * 0.5; g *= 1.0 - 0.5 * smoothstep(0.12, 0.03, f);
        float ly = vRp.y * 0.62 + 2.2 * fb2(vRp.xz * 0.13) + 0.55 * n1(vRp.xz * 0.7), bed = fract(ly), jo = smoothstep(0.0, 0.10, bed) * smoothstep(1.0, 0.93, bed), id = h1(vec2(floor(ly), 3.0));
                vec3 rk = mix(vec3(0.16, 0.115, 0.16), vec3(0.36, 0.235, 0.24), id) * (0.65 + 0.6 * fb3(vec2((vRp.x - vRp.z) * 1.1, vRp.y * 3.0))) * (0.72 + 0.28 * jo) * (0.75 + 0.5 * n1(vec2((vRp.x - vRp.z) * 2.6 + id * 9.0, vRp.y * 0.7)));
        { vec3 rw = pow(abs(normalize(vRn)), vec3(6.0)); rw /= rw.x + rw.y + rw.z; vec4 kx = texture2D(uRockT, vRp.zy / 6.5), kz = texture2D(uRockT, vRp.xy / 6.5 + 0.37); float kr = kx.r * rw.x + kz.r * rw.z + 0.5 * rw.y, kh = kx.g * rw.x + kz.g * rw.z + 0.6 * rw.y; rk *= (0.35 + 1.25 * kr) * (0.45 + 0.55 * smoothstep(0.2, 0.55, kh)); } diffuseColor.rgb = mix(g, rk, st); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 rw = pow(abs(normalize(vRn)), vec3(6.0)); rw /= rw.x + rw.y + rw.z; vec3 rp = vRp / 6.5; vec2 nx = texture2D(uRockN, rp.zy).rg - 0.5, nz = texture2D(uRockN, rp.xy + 0.37).rg - 0.5;      // the canyon's split face, laid on the steep
        normal = normalize(normal - mat3(viewMatrix) * (vec3(0.0, nx.g, nx.r) * rw.x + vec3(nz.r, nz.g, 0.0) * rw.z) * 1.3 * smoothstep(0.90, 0.62, normalize(vRn).y)); }`); };
  m.customProgramCacheKey = () => 'ridge4'; return m;
}

// ---------------------------------------------------------------- small geometry: strips of leaf and petal
class Tri { constructor() { this.p = []; this.c = []; this.n = []; }
  strip(pts, wid, side, c0, c1) {      // a ribbon along pts, wid(t) wide across `side`
    const n = pts.length - 1, a = new THREE.Vector3(), b = new THREE.Vector3(), col = new THREE.Color(), rows = pts.map((p, i) => { const t = i / n, w = wid(t) / 2; return [p.clone().addScaledVector(side, -w), p.clone().addScaledVector(side, w), t]; });
    for (let i = 0; i < n; i++) { const [A, B, t0] = rows[i], [C, D, t1] = rows[i + 1], N = a.subVectors(B, A).cross(b.subVectors(C, A)).normalize().clone(); if (N.y < 0) N.negate(); N.y += 0.6; N.normalize();
      for (const [q, t] of [[A, t0], [B, t0], [C, t1], [B, t0], [D, t1], [C, t1]]) { this.p.push(q.x, q.y, q.z); this.n.push(N.x, N.y, N.z); col.copy(c0).lerp(c1, t); this.c.push(col.r, col.g, col.b); } } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; } }
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), C3 = (h) => new THREE.Color(h);
let GEOS = null;
function geos(r) {
  if (GEOS) return GEOS;
  const blade = (T, a, h, out, w, c0, c1, bx = 0, bz = 0) => { const dx = Math.cos(a), dz = Math.sin(a), pts = []; for (let i = 0; i <= 3; i++) { const t = i / 3; pts.push(v3(bx + dx * out * t * t, h * (t - 0.22 * t * t * (out / h)), bz + dz * out * t * t)); } T.strip(pts, t => w * (1 - t * 0.92), v3(-dz, 0, dx), c0, c1); };
  const grass = [0, 1].map(() => { const T = new Tri(); for (let i = 0; i < 9; i++) blade(T, r() * 6.28, 0.35 + r() * 0.35, 0.12 + r() * 0.3, 0.085, C3(0x39403a), C3(0xb59f8c), (r() - 0.5) * 0.35, (r() - 0.5) * 0.35); return T.geo(); });
  const susuki = [0, 1, 2].map(() => { const T = new Tri(); for (let i = 0; i < 14; i++) blade(T, r() * 6.28, 0.7 + r() * 0.5, 0.3 + r() * 0.6, 0.07, C3(0x232c30), C3(0x8d8078), (r() - 0.5) * 0.25, (r() - 0.5) * 0.25);
    for (let i = 0; i < 5; i++) { const a = r() * 6.28, h = 1.05 + r() * 0.45, o = 0.15 + r() * 0.35, dx = Math.cos(a), dz = Math.sin(a), top = v3(dx * o, h, dz * o);
      T.strip([v3(0, 0, 0), v3(dx * o * 0.4, h * 0.55, dz * o * 0.4), top], () => 0.028, v3(-dz, 0, dx), C3(0x4a4440), C3(0xb09a88));
      for (let k = 0; k < 7; k++) { const b = a + (r() - 0.5) * 1.9, t = k / 7, s = top.clone().add(v3(dx * 0.10 * t, 0.10 * t - 0.02, dz * 0.10 * t)), L = 0.34 + r() * 0.14; T.strip([s, s.clone().add(v3(Math.cos(b) * L * 0.5, 0.10, Math.sin(b) * L * 0.5)), s.clone().add(v3(Math.cos(b) * L, -0.08 - r() * 0.06, Math.sin(b) * L))], q => 0.085 * (1 - q * 0.75), v3(-Math.sin(b), 0, Math.cos(b)), C3(0xf0cdbb), C3(0xfff0e2)); } }
    return T.geo(); });
  // the red spider lily: six petals curling right back, and long stamens reaching out past them in an open bowl
  const head = (() => { const T = new Tri(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, dx = Math.cos(a), dz = Math.sin(a); T.strip([v3(0, 0, 0), v3(dx * 0.12, 0.09, dz * 0.12), v3(dx * 0.25, 0.08, dz * 0.25), v3(dx * 0.30, -0.02, dz * 0.30), v3(dx * 0.24, -0.09, dz * 0.24)], t => 0.075 * Math.sin(Math.PI * (0.14 + t * 0.8)), v3(-dz, 0, dx), C3(0xc01030), C3(0xff3a44)); }
    for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * 6.283, dx = Math.cos(a), dz = Math.sin(a); T.strip([v3(0, 0, 0), v3(dx * 0.2, 0.06, dz * 0.2), v3(dx * 0.38, 0.17, dz * 0.38), v3(dx * 0.43, 0.32, dz * 0.43)], t => 0.022 - 0.008 * t, v3(-dz, 0, dx), C3(0xd01c34), C3(0xff8a7a)); } return T.geo(); })();
  const stem = (() => { const T = new Tri(); for (const a of [0, 1.57]) T.strip([v3(0, 0, 0), v3(0.01, 0.4, 0), v3(0, 0.8, 0)], () => 0.045, v3(Math.cos(a), 0, Math.sin(a)), C3(0x2c3a2c), C3(0x6a5a44)); return T.geo(); })();
  const lily = (() => { const g = new THREE.BufferGeometry(), P = []; for (const n of ['position', 'normal', 'color']) { const a = stem.attributes[n].array, b = head.attributes[n].array.slice(); if (n === 'position') for (let i = 1; i < b.length; i += 3) b[i] += 0.8; const u = new Float32Array(a.length + b.length); u.set(a); u.set(b, a.length); g.setAttribute(n, new THREE.BufferAttribute(u, 3)); } return g; })();
  return GEOS = { grass, susuki, head, stem, lily };
}
const MAT = {};
const matOf = (k, f) => MAT[k] || (MAT[k] = f());
const leafM = () => matOf('leaf', () => setWind(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85 }), 0.16));
const plumeM = () => matOf('plume', () => setWind(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xff8a7a, emissiveIntensity: 0.07 }), 0.24));
const lilyM = () => matOf('lily', () => setWind(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.6, emissive: 0xd01028, emissiveIntensity: 0.5 }), 0.07));

// a corner on the hill: a low stone with red spider lilies standing round it, shut until the tap opens them
const cr = (() => { let s = 77; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();     // the corners' own numbers
let STM = null;
export function makeLily(stoneGeo, r = cr) {
  const G = geos(r), g = new THREE.Group(), fl = [], S = STM || (STM = { g: [1, 2, 3].map(k => stoneGeo(720 + k, 5, 0.22)), m: new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x83798e, roughness: 0.92 }) });
  for (let i = 0; i < 2; i++) { const o = new THREE.Mesh(S.g[Math.floor(r() * 3)], S.m), k = i ? 0.42 : 0.8 + r() * 0.2; o.scale.set(k * 1.15, k * 0.8, k); o.position.set(i ? 0.75 : 0, k * 0.3, i ? 0.4 : 0); o.rotation.y = r() * 6; o.castShadow = o.receiveShadow = true; g.add(o); }
  const n = 5 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.6, d = 0.55 + r() * 0.65, f = new THREE.Group(), k = 0.95 + r() * 0.5, st = new THREE.Mesh(G.stem, lilyM()), hd = new THREE.Mesh(G.head, lilyM());
    f.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); f.rotation.set((r() - 0.5) * 0.24, r() * 6, (r() - 0.5) * 0.24); f.scale.setScalar(k); hd.position.y = 0.8; st.castShadow = hd.castShadow = true; hd.scale.set(0.22, 0.5, 0.22); f.add(st, hd); g.add(f); fl.push({ hd, dl: r() * 0.16 }); }
  return { g, w: 2.3, d: 2.3, h: 1.2, kind: 'lily', react() { tween(0.7, u => { const t0 = u * 0.6; for (const f of fl) { const k = cl((t0 - f.dl) / 0.42), e = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); f.hd.scale.set(0.22 + 0.98 * e, 0.5 + 0.5 * e, 0.22 + 0.98 * e); } }); } };
}
// a corner on the bridge: a low steel post with a lamp in a glass, a shaft of light going up from it on the tap
export function makeDeckLamp() {
  const g = new THREE.Group(), st = matOf('steel', () => new THREE.MeshStandardMaterial({ color: 0x49566a, roughness: 0.42, metalness: 0.55 })), lm = new THREE.MeshBasicMaterial({ color: 0x9ffff0, toneMapped: false });
  const add = (ge, m, y, s = true) => { const o = new THREE.Mesh(ge, m); o.position.y = y; o.castShadow = s; g.add(o); return o; };
  add(new THREE.CylinderGeometry(0.42, 0.5, 0.14, 8), st, 0.07); add(new THREE.CylinderGeometry(0.2, 0.3, 0.6, 8), st, 0.42); add(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 16), st, 0.76); const bulb = add(new THREE.CylinderGeometry(0.17, 0.17, 0.34, 14), lm, 0.96, false); add(new THREE.ConeGeometry(0.36, 0.2, 16), st, 1.24);
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78, b = add(new THREE.CylinderGeometry(0.018, 0.018, 0.4, 5), st, 0.96, false); b.position.x = Math.cos(a) * 0.23; b.position.z = Math.sin(a) * 0.23; }
  const bm = new THREE.ShaderMaterial({ clipping: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 } }, vertexShader: '#include <clipping_planes_pars_vertex>\nvarying vec2 vUv; void main() { vUv = uv; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <clipping_planes_vertex>\n}', fragmentShader: '#include <clipping_planes_pars_fragment>\nuniform float uK; varying vec2 vUv; void main() {\n#include <clipping_planes_fragment>\ngl_FragColor = vec4(vec3(0.45, 1.0, 0.86) * uK * pow(max(1.0 - vUv.y, 0.0), 1.6), 1.0); }' });
  const beam = add(new THREE.CylinderGeometry(0.34, 0.2, 6, 14, 1, true), bm, 4.0, false); beam.visible = false;
  return { g, w: 1.0, d: 1.0, h: 1.4, kind: 'decklamp', react() { tween(0.8, u => { const k = 1 - u; beam.visible = k > 0; bm.uniforms.uK.value = k * k * 0.9; lm.color.setRGB(0.36 + 1.6 * k, 1 + 1.4 * k, 0.87 + 1.3 * k); bulb.scale.y = 1 + 0.25 * k; }); } };
}

// ---------------------------------------------------------------- everything, in its place
export function launchBuild(ctx) {
  const { world, r, Y, F, P, low, HILL, VOID, PILLARB, makePod, makeBear, glowTex, stoneGeo } = ctx; PTS = P;
  const E = F.climax = { objs: [], Y, HILL, VOID, PILLARB, P, near: [] };
  const keep = (o) => { o.visible = false; if (!o.parent) world.root.add(o); E.objs.push(o); return o; };
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = v3(0, 1, 0), on = (x, z) => Y + E.gy(x, z);
  U.uPC.value.set(PAD.x, Y - BAY, PAD.z);

  // the ships: where each goes up from, one for every tap of the hill; the streets go dark in the same order
  const taps = P.filter((p, i) => i && !p.end && p.beat >= HILL && p.beat < 379), LAT = [38, -34, 74, 12, -62, 52, -14, 92, -44, 26, 64, -78, 6, 44];
  E.sites = taps.slice(0, 14).map((c, i) => { const s = 74 + (i * 37) % 62, l = LAT[i % LAT.length]; return { beat: c.beat, x: c.x + (s + l) * Q, z: c.z + (s - l) * Q }; });
  U.uSite.value.forEach((u, i) => { const s = E.sites[i]; s ? u.set(s.x, s.z, s.beat) : u.set(1e5, 1e5, 1e9); });

  // sky and sea
  E.dome = keep(new THREE.Mesh(new THREE.SphereGeometry(440, 48, 24), domeMat())); E.dome.renderOrder = -9; E.dome.frustumCulled = false;
  { const g = new THREE.PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2), o = keep(new THREE.Mesh(g, bayMat())); o.position.set(OX + 50, Y - BAY, OZ + 60); o.frustumCulled = false; o.renderOrder = -8; E.bay = o; }
  { const wx = 1386, wz = 1461, pts = []; for (let b = 366; b < 397; b += 1) pts.push(posAt(P, b)); let sd = 4711; const r1 = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    E.town = keep(townBuild({ r: r1, Y, BAY, low, U, skyU, NOISE, SKY, toS, coast, ridgeD, ridgeH, OX, OZ, PAD, near: (x, z) => { let d = 1e9; for (const p of pts) d = Math.min(d, Math.hypot(p.x - x, p.z - z)); return d; }, keepOff: (x, z) => Math.hypot(x - wx, z - wz) < 10 }));
    E.wheel = keep(wheelBuild(wx, Y - BAY, wz, 3.75, E.town)); E.wheel.scale.setScalar(1.6); }

  // the ridge
  { const st = low ? 1.7 : 1.15, x0 = 1212, x1 = 1362, z0 = 1296, z1 = 1466, nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), idx = new Int32Array((nx + 1) * (nz + 1)).fill(-1), pos = [], col = [], ix = [], c = new THREE.Color();
    const T = [C3(0x4a5552), C3(0x6b6860), C3(0x5a4a52), C3(0x3c3644)], h = new Float32Array((nx + 1) * (nz + 1)), dd = new Float32Array(h.length);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const k = i * (nz + 1) + j, x = x0 + i * st, z = z0 + j * st; dd[k] = ridgeD(x, z); h[k] = dd[k] < 46 ? ridgeH(x, z) : -99; }
    const vert = (i, j) => { const k = i * (nz + 1) + j; if (idx[k] >= 0) return idx[k]; const x = x0 + i * st, z = z0 + j * st, y = h[k], sl = Math.abs((h[Math.min(nx, i + 1) * (nz + 1) + j] || y) - (h[Math.max(0, i - 1) * (nz + 1) + j] || y)) + Math.abs((h[i * (nz + 1) + Math.min(nz, j + 1)] || y) - (h[i * (nz + 1) + Math.max(0, j - 1)] || y)), n = hn(x * 0.45, z * 0.45);
      const steep = sm(0.7, 2.0, sl / st); c.copy(T[0]).lerp(T[1], n).lerp(steep > 0 ? T[2].clone().lerp(T[3], hn(x * 0.9, y * 1.4 + z * 0.2)) : T[2], steep); c.multiplyScalar(0.86 + 0.28 * hn(x * 1.3, z * 1.3)); if (y < -BAY * 0.6) c.multiplyScalar(0.75);
      idx[k] = pos.length / 3; pos.push(x, Y + y, z); col.push(c.r, c.g, c.b); return idx[k]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const ks = [i * (nz + 1) + j, (i + 1) * (nz + 1) + j, i * (nz + 1) + j + 1, (i + 1) * (nz + 1) + j + 1]; if (ks.some(k => h[k] < -90) || ks.every(k => h[k] < -BAY - 1)) continue;
      const a = vert(i, j), b = vert(i, j + 1), e = vert(i + 1, j + 1), f = vert(i + 1, j); ix.push(a, b, e, a, e, f); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals();
    const o = keep(new THREE.Mesh(g, ridgeMat())); o.receiveShadow = true; o.castShadow = false; o.frustumCulled = false; E.ridge = o;
    // the ground as it is drawn (its own triangles), so that nothing stands in the air over it where the ridge breaks off; and how steep it is there
    E.gy = (x, z) => { const u = Math.min(nx - 1.001, Math.max(0, (x - x0) / st)), v = Math.min(nz - 1.001, Math.max(0, (z - z0) / st)), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, H = (a, b) => { const q = h[a * (nz + 1) + b]; return q < -90 ? ridgeH(x0 + a * st, z0 + b * st) : q; }, A = H(i, j), B = H(i, j + 1), E2 = H(i + 1, j + 1), F2 = H(i + 1, j); return fv > fu ? A + (B - A) * fv + (E2 - B) * fu : A + (F2 - A) * fu + (E2 - F2) * fv; };
    E.steep = (x, z) => Math.hypot(E.gy(x + 0.6, z) - E.gy(x - 0.6, z), E.gy(x, z + 0.6) - E.gy(x, z - 0.6)) / 1.2; }

  // what grows on it: short grass all over, pampas grass thick along the rim, red lilies in drifts, dark trees with their roots down the slope
  const G = geos(r), place = (geoms, m, n, ok, size, sh = false) => { const sets = geoms.map(() => []); let t = 0, c = 0; while (c < n && t++ < n * 12) { const b = 355 + r() * (CAPE - 355), p = posAt(P, b), a = r() * 6.283, d = 1.0 + Math.pow(r(), 0.8) * 17, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, dr = ridgeD(x, z), k = ok(x, z, dr); if (!k || r() > k) continue; sets[Math.floor(r() * geoms.length)].push([x, on(x, z), z, size() * (0.8 + 0.4 * r())]); c++; }
    geoms.forEach((g, i) => { const im = new THREE.InstancedMesh(g, m, Math.max(1, sets[i].length)); sets[i].forEach(([x, y, z, s], j) => im.setMatrixAt(j, M.compose(v3(x, y - 0.03 - 0.12 * Math.min(1, E.steep(x, z)), z), q.setFromAxisAngle(up, r() * 6.283), v3(s, s, s)))); im.count = sets[i].length; im.castShadow = sh; im.receiveShadow = true; im.frustumCulled = false; keep(im); }); };
  const flat = (x, z) => ridgeH(x, z) > -4.5 && E.steep(x, z) < 0.75;     // (what grows grows on ground, not on the cliff's face)
  place(G.grass, leafM(), low ? 1300 : 3800, (x, z, d) => d > 0.75 && flat(x, z) ? 0.35 + 0.65 * sm(0.3, 0.6, hn(x * 0.35, z * 0.35)) : 0, () => 1.0);
  place(G.susuki, plumeM(), low ? 260 : 640, (x, z, d) => d > 2.0 && flat(x, z) ? sm(0.42, 0.62, hn(x * 0.16 + 5, z * 0.16)) * sm(1.8, 5.5, d) : 0, () => 0.95, !low);
  place([G.lily], lilyM(), low ? 200 : 520, (x, z, d) => d > 1.2 && ridgeH(x, z) > -2 && E.steep(x, z) < 0.6 ? sm(0.56, 0.72, hn(x * 0.2 + 31, z * 0.2 + 7)) * sm(8.5, 5, d) : 0, () => 0.95);
  { const leaf = PL.leafMat(PL.leafTex([0x4e7a78, 0x5f8a7c, 0x46687a, 0x7a9a80], 'pine', 3)), bark = PL.barkMat(0x6a5258), T = [0, 1, 2].map(i => PL.pineTreeGeo(40 + i, { H: 5.6 })), L = [[], [], []]; let c = 0;      // black pines along the rim, rooted where there is ground to root in
    for (let t = 0; t < 1600 && c < (low ? 16 : 34); t++) { const p = posAt(P, 352 + r() * (CAPE - 352)), a = r() * 6.283, d = 7 + r() * 14, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = E.gy(x, z); if (y > -2.2 || y < -10 || E.steep(x, z) > 2.1 || L.some(s => s.some(o => Math.hypot(o[0] - x, o[2] - z) < 2.6))) continue; let lo = y; for (const [q1, q2] of [[0.3, 0], [-0.3, 0], [0, 0.3], [0, -0.3]]) lo = Math.min(lo, E.gy(x + q1, z + q2)); L[c++ % 3].push([x, Y + lo - 0.1, z, Math.min(1.1, (0.62 + r() * 0.4) * (y < -4 ? 1.1 : 0.85))]); }
    T.forEach((t, i) => { for (const [ge, m] of [[t.wood, bark], [t.leaves, leaf]]) { const im = new THREE.InstancedMesh(ge, m, Math.max(1, L[i].length)); L[i].forEach(([x, y, z, s], j) => im.setMatrixAt(j, M.compose(v3(x, y, z), q.setFromEuler(new THREE.Euler(0.05 * Math.sin(j), j * 2.1 + i, 0.05 * Math.cos(j * 2))), v3(s, s, s)))); im.count = L[i].length; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; keep(im); } }); }
  // rocks breaking out of the ground at the rim: split stone, sunk a good third into it
  { const gs = [1, 2, 3].map(k => crackGeo(700 + k, 14)), m = rockFinish(new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x77656f, roughness: 0.92 }), { dust: 0x9a7f78, dustK: 0.35, crack: 0x2a1c2a, size: 2.6, bump: 1.4 }), S = [[], [], []]; let c = 0;
    for (let t = 0; t < 2600 && c < 58; t++) { const p = posAt(P, 356 + r() * (CAPE - 355)), a = r() * 6.283, d = 3.4 + r() * 11, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, y = E.gy(x, z), dr = ridgeD(x, z), k = 0.35 + r() * r() * 1.3; if (y < -6 || dr < 2.6 + k || E.steep(x, z) > 1.3 || (y > -0.4 && r() < 0.75)) continue; S[c++ % 3].push([x, Y + y + k * (0.22 - 0.3 * Math.min(1, E.steep(x, z))), z, k]); }
    gs.forEach((g, i) => { const im = new THREE.InstancedMesh(g, m, Math.max(1, S[i].length)); S[i].forEach(([x, y, z, s], j) => im.setMatrixAt(j, M.compose(v3(x, y, z), q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.4, r() * 6, (r() - 0.5) * 0.4)), v3(s * 1.15, s * 0.95, s)))); im.count = S[i].length; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; keep(im); }); }
  // the look-out: a bench at the rim, her bear and her red school bag on it, facing the planet
  { let best = null; for (let b = 372.4; b < 377; b += 0.1) { const p = posAt(P, b); for (let d = 2.8; d < 6; d += 0.3) { const x = p.x + d * Q, z = p.z - d * Q; let lo = 9, hi = -9; for (const [a1, a2] of [[1, 1], [-1, -1], [0.5, -0.5], [-0.5, 0.5], [1.3, 0.5], [-0.5, -1.3]]) { const y = E.gy(x + a1, z + a2); lo = Math.min(lo, y); hi = Math.max(hi, y); } if (hi - lo > 0.4 || lo < -0.5) continue; const dr = ridgeD(x, z); if (dr > 2.7 && world.fits(x - 1.6, x + 1.6, z - 1.6, z + 1.6, { b0: 365, b1: 379 }) && (!best || dr > best.dr)) best = { x, z, dr, lo }; } }
    if (best) { const g = new THREE.Group(), wd = new THREE.MeshStandardMaterial({ color: 0x8a5f48, roughness: 0.8 }), ir = new THREE.MeshStandardMaterial({ color: 0x3a3440, roughness: 0.5, metalness: 0.5 }), bx = (w, h, d, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
      for (let i = 0; i < 3; i++) bx(2.6, 0.06, 0.17, wd, 0, 0.5, -0.2 + i * 0.2); for (let i = 0; i < 2; i++) bx(2.6, 0.17, 0.05, wd, 0, 0.76 + i * 0.22, -0.37 - i * 0.05, -0.2); for (const x of [-1.05, 1.05]) { bx(0.07, 0.5, 0.5, ir, x, 0.25, 0); bx(0.07, 0.62, 0.07, ir, x, 0.78, -0.4, -0.2); }
      const bear = makeBear(); bear.g.scale.setScalar(0.3); bear.g.position.set(-0.45, 0.53, 0); g.add(bear.g);
      const red = new THREE.MeshStandardMaterial({ color: 0xc8202c, roughness: 0.45 }), bag = new THREE.Group(), bb = (ge, x, y, z) => { const o = new THREE.Mesh(ge, red); o.position.set(x, y, z); o.castShadow = true; bag.add(o); return o; }; bb(new THREE.BoxGeometry(0.52, 0.42, 0.26), 0, 0.21, 0); const lid = bb(new THREE.CylinderGeometry(0.13, 0.13, 0.52, 14, 1, false, 0, Math.PI), 0, 0.42, 0); lid.rotation.z = Math.PI / 2; bb(new THREE.BoxGeometry(0.5, 0.34, 0.03), 0, 0.25, 0.145); bag.position.set(0.55, 0.53, -0.02); bag.rotation.y = 0.25; g.add(bag);
      g.position.set(best.x, Y + best.lo, best.z); g.rotation.y = Math.PI / 4; g.scale.setScalar(1.25); keep(g); world.boxes.push({ x0: best.x - 1.4, x1: best.x + 1.4, z0: best.z - 1.4, z1: best.z + 1.4 }); world.solids.add(g, { name: 'hill bench' }); E.bench = g; } }

  // the pagoda on its knoll, over the roofs
  { const g = new THREE.Group(), roof = new THREE.MeshStandardMaterial({ color: 0x2c2836, roughness: 0.8 }), wall = new THREE.MeshStandardMaterial({ color: 0x9a3a30, roughness: 0.8, emissive: 0xff7a30, emissiveIntensity: 0.4 }), ad = (ge, m, y) => { const o = new THREE.Mesh(ge, m); o.position.y = y; o.rotation.y = Math.PI / 4; g.add(o); return o; };
    for (let i = 0; i < 5; i++) { const w = 3.1 - i * 0.38, y = i * 2.5; ad(new THREE.CylinderGeometry(w * 0.78, w * 0.8, 1.7, 4), wall, y + 0.85); const rf = new THREE.CylinderGeometry(w * 0.55, w * 1.62, 0.95, 4, 3), p = rf.attributes.position; for (let k = 0; k < p.count; k++) { const t = (p.getY(k) + 0.475) / 0.95, rr = Math.hypot(p.getX(k), p.getZ(k)); if (rr > 0.01) p.setY(k, p.getY(k) + 0.32 * (1 - t) * (1 - t) - 0.12 * Math.sin(Math.PI * t)); } rf.computeVertexNormals(); ad(rf, roof, y + 2.05); }
    ad(new THREE.CylinderGeometry(0.07, 0.12, 3.6, 8), roof, 14.2); for (let k = 0; k < 5; k++) ad(new THREE.TorusGeometry(0.34 - k * 0.03, 0.05, 6, 14).rotateX(Math.PI / 2), roof, 13.4 + k * 0.42);
    const kn = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, 6.284, 0, 1.571), new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 1 })); kn.scale.set(13, 5, 12);
    { const T = PL.broadTreeGeo(63, { H: 4.2, spread: 2.1, far: true }), lf = PL.leafMat(PL.leafTex([0x7a3a34, 0x9a4c38, 0x5a3440, 0x8a5a3c], 'broad', 5)), wd = PL.barkMat(0x3c3034), N = low ? 26 : 48, Li = []; let h7 = 7; const r7 = () => { h7 = (h7 * 16807) % 2147483647; return h7 / 2147483647; }; for (let i = 0; i < N; i++) { const a = i * 2.39996, d = 0.44 + 0.54 * Math.sqrt((i + 0.5) / N); Li.push([Math.cos(a) * 13 * d, 5 * Math.sqrt(1 - d * d) - 0.3, Math.sin(a) * 12 * d, 0.6 + 0.35 * r7(), r7() * 6]); }
      for (const [ge, m] of [[T.wood, wd], [T.leaves, lf]]) { const im = new THREE.InstancedMesh(ge, m, N); Li.forEach(([x, y, z, s, a], i) => im.setMatrixAt(i, M.compose(v3(x, y, z), q.setFromAxisAngle(up, a), v3(s, s, s)))); im.frustumCulled = false; kn.userData.trees = [...(kn.userData.trees || []), im]; } } const wrap = new THREE.Group(); g.position.y = 4.6; wrap.add(kn, g, ...kn.userData.trees);
    const s = 46, l = 58; wrap.position.set(OX + (s + l) * Q, Y - BAY - 0.2, OZ + (s - l) * Q); wrap.scale.setScalar(1.15); keep(wrap); E.pagoda = wrap; }

  // the bridge: a deck as wide as a street, its shape taken from the way itself, edges of light; a lattice of steel under it, piers down into the water
  { const st = 0.55, W = 3.3, B0 = 381.8, B1 = 398.4, e0 = posAt(P, B0), e1 = posAt(P, B1), x0 = Math.floor(e0.x - W - 1), x1 = e1.x + W + 1, z0 = 1426, z1 = e1.z + W + 1, nx = Math.ceil((x1 - x0) / st), nz = Math.ceil((z1 - z0) / st), D = new Float32Array((nx + 1) * (nz + 1)), pos = [], aD = [], aS = [], ix = [], id = new Int32Array(D.length).fill(-1);      // (as far as the way goes: it used to stop at a fixed line and left half a road at beat 395)
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) D[i * (nz + 1) + j] = distToPath(P, x0 + i * st, z0 + j * st, B0, B1);
    const vt = (i, j) => { const k = i * (nz + 1) + j; if (id[k] >= 0) return id[k]; const x = x0 + i * st, z = z0 + j * st; id[k] = aD.length; pos.push(x, 0, z); aD.push(D[k]); aS.push(beatNear(P, x, z)); return id[k]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (Math.min(D[i * (nz + 1) + j], D[(i + 1) * (nz + 1) + j], D[i * (nz + 1) + j + 1], D[(i + 1) * (nz + 1) + j + 1]) > W) continue; const a = vt(i, j), b = vt(i, j + 1), e = vt(i + 1, j + 1), f = vt(i + 1, j); ix.push(a, b, e, a, e, f); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(aD, 1)); g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1)); g.setIndex(ix);
    const deck = (dark) => { const m = new THREE.MeshStandardMaterial({ color: dark ? 0x161d2c : 0x5b6680, roughness: 0.5, metalness: 0.3, side: dark ? THREE.DoubleSide : THREE.FrontSide });
      m.onBeforeCompile = (sh) => { sh.uniforms.uB = U.uB; sh.uniforms.uPil = U.uPil; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aD, aS; varying float vD2, vS2; varying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD2 = aD; vS2 = aS; vWp = (modelMatrix * vec4(position, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uB, uPil; varying float vD2, vS2; varying vec3 vWp;').replace('#include <map_fragment>', `if (vD2 > ${W.toFixed(2)}) discard;
          { vec2 q = vWp.xz / 2.4, f = abs(fract(q) - 0.5); float jn = smoothstep(0.485, 0.5, max(f.x, f.y)); diffuseColor.rgb *= (1.0 - 0.5 * jn) * (0.86 + 0.2 * fract(sin(dot(floor(q), vec2(12.98, 78.23))) * 43758.5)); diffuseColor.rgb *= mix(1.0, 0.45, smoothstep(${(W - 0.62).toFixed(2)}, ${(W - 0.55).toFixed(2)}, vD2)); }`)
          .replace('#include <emissivemap_fragment>', dark ? '' : `{ float ed = smoothstep(${(W - 0.34).toFixed(2)}, ${(W - 0.27).toFixed(2)}, vD2) * (1.0 - smoothstep(${(W - 0.17).toFixed(2)}, ${(W - 0.1).toFixed(2)}, vD2)), run = exp(-abs(vS2 - uB - 1.0 - 3.0 * fract(uB)) * 2.6), done = smoothstep(uB + 0.15, uB - 0.1, vS2);
              totalEmissiveRadiance += ed * (vec3(0.16, 0.42, 0.62) * 0.5 + vec3(0.45, 1.0, 0.92) * run * 2.4 + mix(vec3(1.0, 0.36, 0.55), vec3(0.3, 1.0, 0.82), clamp(uPil, 0.0, 1.0)) * done * 1.1);
              float dash = step(fract(vS2 * 2.0), 0.4) * smoothstep(0.13, 0.08, vD2); totalEmissiveRadiance += vec3(0.5, 0.65, 0.8) * dash * 0.10; }`); };
      m.customProgramCacheKey = () => 'deck' + dark; return m; };
    const a = keep(new THREE.Mesh(g, deck(false))); a.position.y = Y - 0.015; a.receiveShadow = true; const b = keep(new THREE.Mesh(g, deck(true))); b.position.y = Y - 0.62; for (const o of [a, b]) o.frustumCulled = false; E.deck = a;
    // side plates, lattice and piers, along the straight and round the turns
    const st2 = matOf('steel2', () => new THREE.MeshStandardMaterial({ color: 0x3c475c, roughness: 0.5, metalness: 0.5 })), bars = [], bar = (A, B, w) => bars.push([A, B, w]);
    for (let bt = 382.4; bt < 389.3; bt += 0.5) { const p = posAt(P, bt), z = p.z, z2 = z + 3.6; for (const sd of [-1, 1]) { const x = p.x + sd * (W - 0.15); bar(v3(x, Y - 0.32, z), v3(x, Y - 0.32, z2), 0.32); bar(v3(x, Y - 2.6, z), v3(x, Y - 2.6, z2), 0.2); bar(v3(x, Y - 0.4, z), v3(x, Y - 2.6, z + 1.8), 0.13); bar(v3(x, Y - 2.6, z + 1.8), v3(x, Y - 0.4, z2), 0.13); } }
    for (let bt = 382.6; bt < 398; bt += bt < 389 ? 2.2 : 2.6) { const p = posAt(P, bt); for (const sx of [-2.2, 2.2]) bar(v3(p.x + sx, Y - 0.6, p.z), v3(p.x + sx * 1.7, Y - BAY - 1, p.z), 0.5); bar(v3(p.x - 2.8, Y - 7, p.z), v3(p.x + 2.8, Y - 7, p.z), 0.3); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), st2, bars.length), d = v3(), mid = v3(); bars.forEach(([A, B, w], i) => { d.subVectors(B, A); const L = d.length(); im.setMatrixAt(i, M.compose(mid.addVectors(A, B).multiplyScalar(0.5), q.setFromUnitVectors(v3(0, 0, 1), d.normalize()), v3(w, w, L))); }); im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; keep(im);
    // the lamps: a pair on every beat of the long run, a tall mast on the far side, a low one on the near; they come on two beats before the line
    E.masts = []; const pole = new THREE.CylinderGeometry(0.05, 0.09, 1, 8).translate(0, 0.5, 0);
    for (let bt = 382.8; bt < 388; bt += 1) { const p = posAt(P, bt); for (const sd of [1, -1]) { const H = sd > 0 ? 4.6 : 0.9, g2 = new THREE.Group(), pl = new THREE.Mesh(pole, st2), lm = new THREE.MeshBasicMaterial({ color: 0x20303a, toneMapped: false }), hd = new THREE.Mesh(new THREE.CapsuleGeometry(sd > 0 ? 0.13 : 0.1, sd > 0 ? 0.75 : 0.3, 4, 10), lm), gm = new THREE.SpriteMaterial({ map: glowTex(), color: 0x9fffee, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), gl = new THREE.Sprite(gm);
      pl.scale.y = H; pl.castShadow = true; hd.position.y = H; if (sd > 0) { hd.rotation.z = Math.PI / 2; hd.position.x = -0.35; } gl.position.copy(hd.position); g2.add(pl, hd, gl); g2.position.set(p.x + sd * (W - 0.4), Y, p.z); keep(g2); E.masts.push({ b: bt - 2, lm, gm, gl, S: sd > 0 ? 3.4 : 1.9 }); } }
  }

  // the tower in the bay: a drum of concrete on the water, rings of light, four gantries that lean back when it goes, the pod in the middle
  { const g = new THREE.Group(), con = new THREE.MeshStandardMaterial({ color: 0x6d7488, roughness: 0.8 }), st = new THREE.MeshStandardMaterial({ color: 0xa24a3c, roughness: 0.6, metalness: 0.3 }), wh = new THREE.MeshStandardMaterial({ color: 0xaab2c4, roughness: 0.55, metalness: 0.3 }), top = BAY - 4.5, cy = (rt, rb, h, m, y, n = 40) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, n), m); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
    cy(14, 16.5, 3.2, con, 0.4, 48); cy(8.6, 10, top, con, top / 2, 40); cy(12.5, 9.4, 1.6, con, top - 0.8, 48); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, o = new THREE.Mesh(new THREE.BoxGeometry(0.7, top, 1.4), con); o.position.set(Math.cos(a) * 9.6, top / 2, Math.sin(a) * 9.6); o.rotation.y = -a; g.add(o); }
    E.rings = [6.2, 9, 11.8].map((R) => { const m = new THREE.MeshBasicMaterial({ color: 0x3a8a90, toneMapped: false }), o = new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 6, 72).rotateX(Math.PI / 2), m); o.position.y = top + 0.08; g.add(o); return m; });
    E.gantry = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.9, arm = new THREE.Group(), H = 15, L2 = [], b2 = (A, B, w) => L2.push([A, B, w]);
      for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) b2(v3(x, 0, z), v3(x * 0.8, H, z * 0.8), 0.16); for (let y = 0; y < H; y += 1.5) for (let s = 0; s < 4; s++) { const c = [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]], A = c[s], B = c[(s + 1) % 4]; b2(v3(A[0], y, A[1]), v3(B[0], y + 1.5, B[1]), 0.08); b2(v3(A[0], y, A[1]), v3(B[0], y, B[1]), 0.08); } for (const y of [4.5, 8.5]) { b2(v3(-0.5, y, 0), v3(-3.4, y, 0), 0.22); b2(v3(-0.5, y + 1, 0), v3(-3.2, y, 0), 0.1); }
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), i % 2 ? wh : st, L2.length), d = v3(), mid = v3(); L2.forEach(([A, B, w], k) => { d.subVectors(B, A); const L = d.length(); im.setMatrixAt(k, M.compose(mid.addVectors(A, B).multiplyScalar(0.5), q.setFromUnitVectors(v3(0, 0, 1), d.normalize()), v3(w, w, L))); }); im.castShadow = true; im.frustumCulled = false; arm.add(im);
      const rl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff4a3a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); rl.position.y = H + 0.4; rl.scale.setScalar(2.4); arm.add(rl);
      const piv = new THREE.Group(); piv.position.set(Math.cos(a) * 5.4, top, Math.sin(a) * 5.4); piv.rotation.y = -a; piv.add(arm); g.add(piv); E.gantry.push({ arm, rl, ph: i }); }
    const pod = makePod(r); pod.g.scale.setScalar(2.3); pod.g.position.y = top + 0.4; g.add(pod.g); E.pod = pod; E.podY = top + 0.4;
    // searchlights standing round it, their beams meeting over the pod
    E.beams = []; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.1, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uO: { value: 0.3 } }, vertexShader: 'varying vec2 vUv; varying float vF; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(mv.xyz))); gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float uO; varying vec2 vUv; varying float vF; void main() { gl_FragColor = vec4(vec3(0.62, 0.86, 1.0) * uO * pow(max(1.0 - vUv.y, 0.0), 1.5) * smoothstep(0.0, 0.9, vF), 1.0); }' });
      const c = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 0.35, 46, 20, 1, true).translate(0, 23, 0), m), h = new THREE.Group(); h.add(c); h.position.set(Math.cos(a) * 11.4, top, Math.sin(a) * 11.4); c.frustumCulled = false; g.add(h); E.beams.push({ h, m, a }); }
    g.position.set(PAD.x, Y - BAY, PAD.z); keep(g); E.tower = g; E.top = top; }

  // the pillar: a column wide at its foot, white in the middle and sea green at its edge, soft all round
  { const prof = []; for (let i = 0; i <= 40; i++) { const t = i / 40, y = t < 0.5 ? 26 * Math.pow(t * 2, 2.2) : 26 + (t - 0.5) * 2 * 400; prof.push(new THREE.Vector2(1 + 2.6 * Math.exp(-y / 2.4) + 0.5 * Math.exp(-y / 9), y)); }
    const mk = (R, k, soft) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, fog: false, uniforms: { uR: { value: 1 }, uK: { value: 0 }, uT: U.uT },
        vertexShader: `uniform float uR; varying float vF, vY; void main() { vec3 p = position; p.xz *= uR * ${R.toFixed(2)}; vY = p.y; vec4 mv = modelViewMatrix * vec4(p, 1.0); vec3 n = normalize(normalMatrix * vec3(normal.x, normal.y * 0.35, normal.z)); vF = abs(dot(n, normalize(mv.xyz))); gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform float uK, uT; varying float vF, vY; void main() { float e = pow(vF, ${soft.toFixed(2)}); vec3 c = mix(vec3(0.05, 0.62, 0.46), vec3(0.72, 1.0, 0.92), smoothstep(0.25, 0.95, vF)); float st = 0.92 + 0.08 * sin(vY * 0.7 - uT * 38.0); gl_FragColor = vec4(c * e * uK * ${k.toFixed(2)} * st * (1.0 - smoothstep(120.0, 400.0, vY)), 1.0); }` });
      const o = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), m); o.frustumCulled = false; return o; };
    const g = new THREE.Group(); E.pil = [mk(0.55, 3.2, 0.7), mk(1, 1.5, 1.4), mk(2.0, 0.5, 2.6)]; for (const o of E.pil) g.add(o);
    const n = low ? 160 : 420, sd = new Float32Array(n * 4), pp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { sd[i * 4] = r() * 6.283; sd[i * 4 + 1] = 0.5 + r() * 2.6; sd[i * 4 + 2] = r(); sd[i * 4 + 3] = 0.6 + r(); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('aS', new THREE.BufferAttribute(sd, 4));
    E.motes = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: U.uT, uR: { value: 3 }, uK: { value: 0 }, uPx: { value: 700 } }, vertexShader: 'attribute vec4 aS; uniform float uT, uR, uPx; varying float vA; void main() { float t = fract(aS.z + uT * 0.22 * aS.w), y = 90.0 * t * t, a = aS.x + uT * 0.5 * aS.w + t * 3.0, d = uR * aS.y * (1.5 + 1.8 * exp(-t * 6.0)); vec4 mv = modelViewMatrix * vec4(cos(a) * d, y, sin(a) * d, 1.0); vA = smoothstep(0.0, 0.08, t) * (1.0 - t); gl_PointSize = clamp(uPx * 0.42 / -mv.z, 1.0, 14.0); gl_Position = projectionMatrix * mv; }', fragmentShader: 'uniform float uK; varying float vA; void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(0.6, 1.0, 0.9) * smoothstep(0.5, 0.05, d) * vA * uK * 2.0, 1.0); }' })); E.motes.frustumCulled = false; g.add(E.motes);
    g.position.set(PAD.x, Y - BAY + 0.1, PAD.z); keep(g); E.pillar = g; }

  // the ships: a spark with a long trail of lit smoke, bending off as it climbs
  { const n = 22, g = new THREE.BufferGeometry(), pos = [], ix = []; for (let i = 0; i <= n; i++) pos.push(-1, i / n, 0, 1, i / n, 0); for (let i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix);
    E.ships = E.sites.map((s, i) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, uniforms: { uA: { value: 0 }, uH: { value: 1 }, uBend: { value: new THREE.Vector2((r() - 0.35) * 0.5, (r() - 0.35) * 0.5) }, uFade: { value: 1 }, uSd: { value: r() * 40 } },
        vertexShader: `uniform float uA, uH, uSd; uniform vec2 uBend; varying vec2 vU; varying float vY; void main() { float t = position.y, y = uH * t; vec3 c = vec3(uBend.x * y * y * 0.006, y, uBend.y * y * y * 0.006), w0 = (modelMatrix * vec4(c, 1.0)).xyz; float age = uA * (1.0 - sqrt(t)); c.x += sin(y * 0.16 + uSd) * age * 0.22; c.z += cos(y * 0.13 + uSd) * age * 0.18;
            float wd = 0.26 + age * 0.46; vec3 w = (modelMatrix * vec4(c, 1.0)).xyz, sd = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - w0)); w += sd * position.x * wd; vU = vec2(position.x, t); vY = y; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
        fragmentShader: `${NOISE} uniform float uA, uFade, uSd; varying vec2 vU; varying float vY; void main() { float x = min(abs(vU.x), 1.0), t = clamp(vU.y, 0.0, 1.0), age = uA * (1.0 - sqrt(t)), n = fb2(vec2(vU.x * 1.6 + uSd, vY * 0.42 - uA * 0.4)); float body = smoothstep(1.0, 0.25, x + (n - 0.5) * 0.95), a = body * mix(0.92, 0.42, smoothstep(0.0, 6.0, age)) * uFade * smoothstep(0.0, 0.03, t);
            vec3 smoke = mix(vec3(0.50, 0.26, 0.42), vec3(1.0, 0.68, 0.62), clamp(0.5 - vU.x * 0.5 + (n - 0.5), 0.0, 1.0)) * 0.95, c = mix(smoke, vec3(2.6, 1.7, 1.05), exp(-age * 2.4)); gl_FragColor = vec4(c, a); }` });
      const trail = new THREE.Mesh(g, m), hd = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffe2c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), foot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xff9a60, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      trail.frustumCulled = false; for (const o of [trail, hd, foot]) { o.visible = false; world.root.add(o); } trail.position.set(s.x, Y - BAY, s.z); foot.position.set(s.x, Y - BAY + 2, s.z); trail.renderOrder = 3; return { ...s, trail, hd, foot, m, t0: 1e9 }; }); }
  return E;
}

const ST = new THREE.Vector3();
export function launchUpdate(F, beat, t, cam, pxH) {
  const E = F.climax; if (!E) return; const on = beat > E.HILL - 0.8 && beat < E.VOID + 1.1;
  if (on !== E.on) { E.on = on; for (const o of E.objs) o.visible = on; if (!on) for (const s of E.ships) s.trail.visible = s.hd.visible = s.foot.visible = false; }
  if (!on) return;
  const SPB = 0.6, tp = (beat - E.PILLARB) * SPB;                      // seconds since the pillar
  townUpdate(E.town, E.wheel, beat, t);
  U.uT.value = t; U.uB.value = beat; U.uNight.value = sm(378, 386, beat) * 0.72 + 0.28 * sm(389, 391, beat);
  U.uK.value = sm(E.HILL - 0.8, E.HILL + 0.6, beat) * (1 - sm(E.VOID - 0.6, E.VOID + 1.0, beat));
  if (cam) E.dome.position.set(cam.x, cam.y, cam.z);
  // the planet: always ahead, coming down on the world as the hill goes by; far off again over the bay
  { const k = sm(366, 380, beat), R = 0.62 + 0.26 * k, el = Math.atan(R) + 0.030 - 0.012 * k, az = 0.80 + 0.06 * sm(374, 386, beat); U.uPR.value = R; U.uPD.value.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); }
  if (cam) { ST.set(PAD.x - cam.x, 0, PAD.z - cam.z).normalize(); U.uPA.value.copy(ST); }
  // the pillar: it bursts wide, then draws in to a thin beam as she goes
  const w = tp <= 0 ? 0 : 0.6 + 7.2 * (1 - Math.exp(-tp * 14)) * Math.exp(-tp * 0.72) + 0.5, k = tp <= 0 ? 0 : (1 - Math.exp(-tp * 18)) * (0.55 + 0.45 * Math.exp(-tp * 0.8)) * (1 - 0.85 * sm(E.VOID - 0.9, E.VOID + 0.9, beat));
  U.uPil.value = k; U.uPilR.value = Math.max(0.4, w); U.uWave.value = tp <= 0 ? -1 : 6 + 62 * tp; U.uCharge.value = tp <= 0 ? sm(E.PILLARB - 4, E.PILLARB - 0.1, beat) : 0;
  E.pillar.visible = tp > 0; for (const o of E.pil) { o.material.uniforms.uR.value = w; o.material.uniforms.uK.value = k; } E.motes.material.uniforms.uR.value = w; E.motes.material.uniforms.uK.value = k; E.motes.material.uniforms.uPx.value = pxH || 700;
  { const g = E.pod.g, c = U.uCharge.value; g.position.y = E.podY + (tp > 0 ? 6 * tp + 34 * tp * tp : c * Math.sin(t * 47) * 0.05); g.visible = tp < 1.7; if (E.pod.gl) E.pod.gl.material.opacity = 0.4 + 0.6 * c; }
  E.rings.forEach((m, i) => { const p = Math.max(0, 1 - ((beat * 1.0 + i * 0.33) % 1) * 2.2), c = 0.35 + 0.9 * p + 1.6 * U.uCharge.value; m.color.setRGB(0.30 * c, 1.0 * c, 0.92 * c); });
  for (const q of E.gantry) { q.arm.rotation.z = -0.62 * sm(E.PILLARB - 2.4, E.PILLARB - 0.6, beat); q.rl.material.opacity = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 3 + q.ph), 4); }
  for (const b of E.beams) { b.h.rotation.set(0, 0, 0); b.h.rotation.order = 'YXZ'; b.h.rotation.y = -b.a - Math.PI / 2; b.h.rotation.x = -(0.30 + 0.16 * Math.sin(t * 0.5 + b.a * 2.1)); b.m.uniforms.uO.value = 0.34 * sm(376, 382, beat) * (1 - sm(E.PILLARB - 0.3, E.PILLARB + 0.4, beat)); }
  for (const m of E.masts) { const a = (beat - m.b) / 0.2, k1 = cl(a), f = a > 0 ? Math.exp(-(beat - m.b) * 2.2) : 0; m.lm.color.setRGB(0.07 + 0.75 * k1 + 1.2 * f, 0.1 + 1.5 * k1 + 1.4 * f, 0.13 + 1.35 * k1 + 1.3 * f); m.gm.opacity = 0.5 * k1 + 0.5 * f; m.gl.scale.setScalar(m.S * (1 + 0.8 * f)); }
  // the ships in the air
  const V = U.uShip.value; let n = 0; for (const s of E.ships) { const a = (beat - s.beat) * SPB, live = a > 0 && a < 11; s.trail.visible = live; s.hd.visible = live && a < 7; s.foot.visible = live && a < 3; if (!live) continue;
    const h = 5 * a + 7.5 * a * a, H = Math.min(h, 260), B = s.m.uniforms.uBend.value; s.m.uniforms.uA.value = a; s.m.uniforms.uH.value = H; s.m.uniforms.uFade.value = 1 - sm(6.5, 11, a);
    s.hd.position.set(s.x + B.x * H * H * 0.006, E.Y - BAY + H, s.z + B.y * H * H * 0.006); s.hd.scale.setScalar(5.5 + 2.5 * Math.exp(-a * 3)); s.foot.scale.setScalar(12 + 10 * Math.min(1, a)); s.foot.material.opacity = 0.75 * Math.exp(-a * 1.5); }
  for (let i = E.ships.length - 1; i >= 0 && n < 6; i--) { const s = E.ships[i], a = (beat - s.beat) * SPB; if (a > 0 && a < 9) V[n++].set(s.x, s.z, t - a, 0); } for (; n < 6; n++) V[n].set(0, 0, 1e6, 0);
}
// a tap: on the hill the ship and the dark streets come by the beat (above); on the bridge a ring goes out over the water under the corner
export function launchTap(F, x, z, t) { if (F.climax) U.uTap.value.set(x, z, t, 0); }

// ---------------------------------------------------------------- the light (world.js palette rows: see zone_dusk.js for the columns)
export const HILL_PAL = [0xffa08c, 2.7, 30, 26, 0xa79ae6, 0x4c3a5a, 0.98, 0x7a78b8, 1.0, 0.75, 0.32, 1.08, [70, 330], 0];
export const LAUNCH_PAL = [0xa9b4ff, 1.9, 26, 30, 0x7f90dc, 0x2a2c4c, 0.86, 0x2c3a70, 1.0, 0.9, 0.3, 1.06, [60, 320], 0];
export const PILLAR_KEYS = [     // [beats after it, sun colour, strength, sky light, strength, exposure, bloom, background]: the sun is the pillar itself, so every shadow points away from it
  [0.15, 0xc8fff0, 5.2, 0xa0ffe6, 1.35, 1.14, 1.35, 0x5ab8b0], [1.6, 0xa0ffe4, 3.4, 0x74d8d0, 1.05, 1.04, 1.1, 0x347890], [4.6, 0x8af0dc, 2.0, 0x5a9cc0, 0.85, 1.0, 1.0, 0x2a4a78]];
// (what changes here while the level plays: put back after a fall, rewind.js)
known(() => [PTS, GEOS, STM]); held([U]);
