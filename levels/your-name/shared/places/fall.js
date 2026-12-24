// The piece comes down: three pictures the size of the screen, one after the other without a cut. Over a sea of cloud at the
// edge of day it falls past the sun; it goes through the cloud and comes out under it; and far below lies the lake, with the
// comet's light drawn across it from shore to shore. It strikes, and everything turns white.
//
//   fall(W, { from, pierce, lake, hit, to })     beats. Cloud rolls over the place we were in from `from` on (one step), the
//     next two are where a picture hands over to the next, at `hit` the white starts, at `to` it is all white and the
//     picture is gone: the place itself takes over from the white there. Keep `hit` to `to` under half a second (PLAN.md 二, 0). No tap in it, for the line is behind the picture.
//     Two and a half to four seconds for each picture.
//
// It is painted, not built: nothing of it stands anywhere, so it looks the same whatever the camera does.
import * as THREE from 'three';
import { held } from 'models/core.js';
import { skyUniforms } from '../engine/skies.js';
import { K, clamp, smooth } from './land.js';

const PAINT = /* glsl */`
varying vec2 v; uniform sampler2D skN, skT2; uniform vec4 fA, fB;      // fA: how far each picture has gone (0..1) and the white; fB: cloud that covers all, for the coming in, first change, second change; time
float torn(vec2 p, float cover) { return 1.7 * (texture2D(skT2, p * vec2(0.23, 0.31) + 0.21).b - 0.80 + 0.52 * cover) + 0.85 * (texture2D(skT2, p * 0.5).r - 0.5) + 0.34 * (texture2D(skT2, p * 1.6 + 0.13).g - 0.55) + 0.15 * (texture2D(skT2, p * 5.3 + 0.4).g - 0.55); }
float heap(vec2 p) { return texture2D(skT2, p).g * 0.62 + texture2D(skT2, p * 0.37 + 0.3).g * 0.75 + texture2D(skT2, p * 3.1).g * 0.22; }
float seg(vec2 p, vec2 a, vec2 b, out float t) { vec2 d = b - a; t = clamp(dot(p - a, d) / max(dot(d, d), 1e-6), 0.0, 1.0); return length(p - a - d * t); }
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 stars(vec2 p, float n) { vec2 g = p * n, i = floor(g), f = fract(g) - 0.5; float h = hash(i); return vec3(0.8, 0.9, 1.0) * step(0.86, h) * (1.0 - smoothstep(0.03, 0.10, length(f - (vec2(hash(i + 3.1), hash(i + 7.7)) - 0.5) * 0.7))); }

// over the clouds, at the edge of day
vec3 above(vec2 p, float w, float k) {
  float hy = 0.20 + 0.16 * k * k, up = (p.y - hy) / 0.8; vec2 S = vec2(-0.26 * w, hy + 0.018), s = p - S; vec3 c;
  float toSun = exp(-abs(s.x) * 1.5);
  if (up > 0.0) {
    c = mix(vec3(0.95, 0.36, 0.13), vec3(0.62, 0.33, 0.40), smoothstep(0.0, 0.10, up)); c = mix(c, vec3(0.20, 0.27, 0.48), smoothstep(0.06, 0.26, up)); c = mix(c, vec3(0.040, 0.115, 0.29), smoothstep(0.18, 0.75, up));
    c += vec3(1.0, 0.62, 0.30) * exp(-length(s * vec2(0.7, 1.4)) * 5.0) * 0.45;
    vec2 q = vec2(p.x * 0.9 / (up + 0.10), 0.42 / (up + 0.10)) + vec2(fB.w * 0.010, 0.0); float n = torn(q * vec2(0.55, 1.0), 0.62), a = smoothstep(0.0, 0.10, n) * smoothstep(0.015, 0.05, up) * (1.0 - smoothstep(0.30, 0.62, up)), l = clamp(0.45 + (n - torn(q * vec2(0.55, 1.0) + vec2(sign(-s.x) * 0.05, 0.05), 0.62)) * 3.0, 0.0, 1.0);
    vec3 cl = mix(mix(vec3(0.30, 0.24, 0.42), vec3(0.17, 0.25, 0.45), smoothstep(0.08, 0.35, up)), mix(vec3(1.25, 0.62, 0.42), vec3(0.62, 0.66, 0.85), smoothstep(0.06, 0.30, up)), l * (0.45 + 0.55 * toSun)); c = mix(c, cl, a * 0.85);
  } else {
    float d = -up + 0.006; vec2 P = vec2(p.x, 0.95) / d * 0.085 + vec2(0.0, fB.w * 0.012); vec2 g = normalize(vec2(S.x - p.x, 0.5)); float h = heap(P), l = clamp(0.50 + (h - heap(P + g * 0.030)) * 3.4 + (h - heap(P + g * 0.10)) * 1.6, 0.0, 1.0), top = smoothstep(0.55, 1.15, h);
    c = mix(vec3(0.33, 0.25, 0.30), vec3(1.05, 0.80, 0.46), l * (0.35 + 0.65 * top)); c += vec3(1.0, 0.70, 0.30) * toSun * (0.10 + 0.45 * l * top); c = mix(vec3(0.95, 0.50, 0.24), c, smoothstep(0.0, 0.05, d));
  }
  float r = length(s); vec3 bow = vec3(smoothstep(0.014, 0.0, abs(r - 0.262)), smoothstep(0.014, 0.0, abs(r - 0.252)), smoothstep(0.016, 0.0, abs(r - 0.240))); c += bow * 0.10 * smoothstep(-0.02, 0.06, s.y);
  float x = abs(s.x), y = abs(s.y); c += vec3(1.0, 0.70, 0.50) * (exp(-x / 0.0035 - y * 3.2) * 0.9 + exp(-x / 0.016 - y * 4.5) * 0.35) + vec3(1.0, 0.72, 0.55) * exp(-y / 0.0035 - x * 4.5) * 0.7 + vec3(1.0, 0.90, 0.66) * (exp(-r / 0.012) * 2.6 + exp(-r / 0.05) * 0.5);
  float an = atan(s.y, s.x); c += vec3(1.0, 0.75, 0.5) * pow(abs(cos(an * 6.0)), 40.0) * exp(-r / 0.05) * 0.7;
  // the piece: a white and golden line with sparks off it, blue beside it, past the sun and down into the cloud
  vec2 A = vec2(0.17 * w + 0.03, 1.25), B = mix(vec2(0.16 * w + 0.01, 1.02), vec2(0.05 * w - 0.02, hy + 0.01), smoothstep(0.0, 0.92, k)); float t, D = seg(p, A, B, t), gl = 0.45 + 0.8 * texture2D(skN, vec2(t * 7.0, fB.w * 0.2)).b;
  c += vec3(1.3, 0.95, 0.55) * exp(-D * D / (0.0000030 + 0.0000050 * (1.0 - t))) * 1.3 + vec3(0.8, 0.36, 0.16) * exp(-D / 0.0045) * 0.45 * gl + vec3(0.06, 0.12, 0.42) * exp(-D / 0.022) * 0.30;
  vec2 u = normalize(B - A), q = vec2(dot(p - B, u), dot(p - B, vec2(-u.y, u.x))); vec2 g = vec2(q.x * 42.0 + fB.w * 6.0, q.y * 110.0), i = floor(g), f = fract(g) - 0.5; float n = hash(i + 2.0); c += mix(vec3(0.5, 0.7, 1.5), vec3(1.5, 0.7, 0.3), step(0.5, fract(n * 13.0))) * step(0.80, n) * step(q.x, 0.0) * (1.0 - smoothstep(0.10, 0.34, length((f - (vec2(hash(i + 1.3), hash(i + 4.1)) - 0.5) * vec2(0.9, 0.5)) * vec2(0.8, 1.0)))) * exp(-abs(q.y) / 0.014) * 1.1;
  c += vec3(1.6, 1.0, 0.7) * exp(-length(p - B) / 0.0035) * 1.4; return c;
}
// under the cloud, where it comes out
vec3 under(vec2 p, float w, float k) {
  vec2 F = vec2(0.02, 0.74), T = mix(vec2(0.012, 0.66), vec2(-0.035, 0.27), k); float edge = 0.70 + 0.05 * (texture2D(skN, vec2(p.x * 0.22 + 0.2, 0.3)).r - 0.5) + 0.02 * (texture2D(skN, vec2(p.x * 0.9, 0.7)).r - 0.5), e = p.y - edge;
  vec3 c = mix(vec3(0.085, 0.24, 0.50), vec3(0.17, 0.215, 0.45), smoothstep(0.05, 0.36, p.y)); c = mix(c, vec3(0.24, 0.155, 0.29), smoothstep(0.30, 0.58, p.y)); c = mix(c, vec3(0.80, 0.50, 0.40), smoothstep(0.58, 0.72, p.y));
  { vec2 q = p - vec2(0.05, 0.27) ; q.y -= 0.34 * q.x; float n = torn(vec2(q.x * 1.1 + 0.4, q.y * 4.0) + vec2(fB.w * 0.01, 0.0), 1.05) - abs(q.y) * (7.0 + 9.0 * max(0.0, q.x)); c = mix(c, mix(vec3(0.45, 0.32, 0.50), vec3(1.0, 0.72, 0.66), smoothstep(0.0, 0.5, n + 5.0 * q.y)), 0.75 * smoothstep(-0.05, 0.25, n)); }
  // what it falls towards: the hills, the round lake between them with the evening in it, the lights of the town on its shore
  { float hz = 0.215, n1 = texture2D(skN, vec2(p.x * 0.31 + 0.15, 0.62)).r, n2 = texture2D(skN, vec2(p.x * 0.23 + 0.55, 0.18)).r, r1 = hz + 0.085 * (n1 - 0.32) + 0.012 * (texture2D(skN, vec2(p.x * 1.9, 0.4)).r - 0.5), r2 = hz - 0.012 + 0.075 * (n2 - 0.45) + 0.010 * (texture2D(skN, vec2(p.x * 2.7, 0.8)).b - 0.5) + 0.05 * smoothstep(0.35, 0.85, abs(p.x));
    c = mix(c, vec3(0.56, 0.42, 0.54), 0.55 * exp(-max(0.0, p.y - hz) / 0.05)); c = mix(c, mix(vec3(0.27, 0.25, 0.42), vec3(0.17, 0.17, 0.32), smoothstep(0.0, 0.05, r1 - p.y)), smoothstep(0.0, 0.003, r1 - p.y)); c = mix(c, vec3(0.075, 0.085, 0.18), smoothstep(0.0, 0.003, r2 - p.y));
    float far = 0.176 + 0.006 * (texture2D(skN, vec2(p.x * 0.8, 0.9)).r - 0.5), near = 0.050 + 0.040 * (texture2D(skN, vec2(p.x * 0.6 + 0.3, 0.1)).r - 0.5) + 0.16 * smoothstep(0.55, 1.0, abs(p.x)) + 0.012 * (texture2D(skN, vec2(p.x * 3.0, 0.6)).b - 0.5), wat = smoothstep(0.0, 0.003, far - p.y) * smoothstep(0.0, 0.004, p.y - near);
    float rip = texture2D(skN, vec2(p.x * 2.0, p.y * 34.0 + fB.w * 0.03)).b, dx = p.x - T.x + 0.015 * (rip - 0.5); vec3 w3 = mix(vec3(0.62, 0.44, 0.52), vec3(0.16, 0.27, 0.50), smoothstep(0.0, 0.10, max(0.0, far - p.y))) * (0.86 + 0.28 * rip); w3 += vec3(1.5, 0.42, 0.30) * exp(-dx * dx / (0.00008 + 0.0009 * max(0.0, far - p.y))) * (0.35 + 0.65 * k) * (0.5 + rip); c = mix(c, w3, wat);
    vec2 g = vec2(p.x, p.y) * vec2(150.0, 210.0), i = floor(g); float hh = hash(i + 11.0), shore = exp(-abs(p.y - far - 0.004) / 0.005) * smoothstep(0.30, 0.55, texture2D(skN, vec2(p.x * 0.7, 0.35)).r) + 0.9 * smoothstep(0.0, 0.004, near - p.y) * smoothstep(0.02, 0.42, p.x + 0.35) * smoothstep(0.75, 0.3, p.x); c += vec3(1.7, 1.05, 0.50) * step(0.72, hh) * shore * (1.0 - smoothstep(0.12, 0.42, length(fract(g) - 0.5))); }
  // its lower side: folds lying one behind the other, a light edge to each
  if (e > -0.06) { float d = max(0.0, e) / 0.30, z = 1.0 / (0.16 + d * 1.5); vec2 P = vec2((p.x - F.x) * z * 0.40 + 0.3, z * 0.42); float n = torn(P * vec2(0.9, 1.0) + vec2(0.0, fB.w * 0.006), 0.95), h = heap(P * vec2(1.0, 0.9)), l = smoothstep(0.35, 0.85, 0.5 + (h - heap(P * vec2(1.0, 0.9) + vec2(0.0, 0.05))) * 3.0);
    vec3 dk = mix(vec3(0.36, 0.26, 0.40), vec3(0.075, 0.085, 0.17), smoothstep(0.0, 0.7, d)), m = mix(dk, mix(vec3(0.85, 0.52, 0.42), vec3(0.17, 0.17, 0.30), smoothstep(0.0, 0.45, d)), l * 0.75); c = mix(c, m, smoothstep(0.0, 0.07, e + 0.05 * n)); }
  // the hole it tore: rags of cloud drawn down after it
  { float y = (F.y - p.y) / 0.26, bend = 0.05 * (texture2D(skN, vec2(p.y * 1.7, 0.2)).r - 0.5), wd = 0.115 * pow(clamp(1.0 - y, 0.0, 1.0), 1.4) + 0.010, x = (p.x - F.x + 0.03 * y - bend) / wd, n = texture2D(skT2, vec2(p.x * 1.4, p.y * 0.8 + fB.w * 0.05)).g + 0.5 * texture2D(skT2, vec2(p.x * 4.0, p.y * 2.4)).g; float grow = smoothstep(0.0, 0.35, k * 1.5 - y * 0.4);
    float a = grow * smoothstep(1.15, 0.80, abs(x) + 0.35 * (n - 0.8)) * smoothstep(-0.75, 0.10, y - 0.35 * (n - 0.8)) * smoothstep(1.02, 0.86, y), hole = smoothstep(0.62, 0.40, abs(x + 0.25)) * smoothstep(0.15, 0.35, y) * smoothstep(0.80, 0.55, y) * smoothstep(0.55, 0.75, n); vec3 m = mix(vec3(0.10, 0.10, 0.20), vec3(0.34, 0.34, 0.50), smoothstep(0.2, 1.0, abs(x)) * n); m += vec3(1.0, 0.55, 0.40) * 0.35 * smoothstep(0.55, 1.0, abs(x)) * smoothstep(0.2, 0.9, y); c = mix(c, m, a * (1.0 - 0.8 * hole)); }
  vec2 A = vec2(F.x - 0.018, 0.55); if (T.y < A.y) { float t, wob = 0.008 * (texture2D(skN, vec2(p.y * 6.0 + fB.w * 0.2, 0.4)).b - 0.5), D = seg(p + vec2(wob, 0.0), A, T, t), n = texture2D(skT2, vec2(p.x * 7.0, p.y * 3.0 + fB.w * 0.4)).g, W = 0.013 * (1.0 - 0.55 * t) * (0.7 + 0.7 * n); c = mix(c, mix(vec3(0.75, 0.55, 0.60), vec3(1.6, 1.35, 1.20), n), smoothstep(W, W * 0.35, D)); c += vec3(0.9, 0.30, 0.30) * exp(-D / 0.012) * 0.30; }
  float r = length(p - T); c += vec3(1.8, 0.28, 0.20) * exp(-r / 0.009) * 2.2 + vec3(0.8, 0.16, 0.18) * exp(-r / 0.035) * 0.5;
  { vec2 q = p - T, g = vec2(q.x * 90.0, q.y * 60.0 - fB.w * 5.0), i = floor(g), f = fract(g) - 0.5; float n = hash(i + 5.0); c += vec3(1.7, 0.35, 0.45) * step(0.84, n) * (1.0 - smoothstep(0.1, 0.32, length(f))) * exp(-abs(q.x) / 0.018) * smoothstep(-0.01, 0.02, q.y) * exp(-max(q.y, 0.0) / 0.14); } return c;
}
// and the lake, far down
vec3 lake(vec2 p, float w, float k) {
  float z = 1.12 - 0.52 * k * k - 0.10 * k; vec2 q = (p - vec2(0.0, 0.47)) * z, m = q / vec2(0.46 * mix(1.0, clamp(w, 0.5, 1.0), 0.75), 0.25); float R = length(m), sh = 1.0 + 0.27 * (texture2D(skN, q * 0.9 + 0.1).r - 0.5) * 2.0 + 0.05 * (texture2D(skN, q * 1.1 + 0.6).b - 0.5) + 0.10 * m.x * m.y, in1 = smoothstep(0.012, -0.012, R - sh);
  vec4 n = texture2D(skN, q * 5.0); float tr = texture2D(skT2, q * 3.2).g * 0.6 + texture2D(skT2, q * 9.0).g * 0.4, ridge = texture2D(skN, q * 1.6 + 0.4).r, slope = clamp(0.5 + 7.0 * (ridge - texture2D(skN, (q + vec2(-0.010, 0.014)) * 1.6 + 0.4).r) + 3.0 * (texture2D(skN, q * 4.1).r - texture2D(skN, (q + vec2(-0.005, 0.007)) * 4.1).r), 0.0, 1.0); vec3 c = mix(vec3(0.006, 0.016, 0.022), vec3(0.026, 0.050, 0.056), tr * 0.8 + 0.5 * (ridge - 0.5)); c = mix(c * 0.60, c * 1.25 + vec3(0.008, 0.015, 0.024), slope); c = mix(c, vec3(0.030, 0.046, 0.056), smoothstep(0.55, 0.62, n.a) * 0.6);
  // roads, and a few fields along the shore
  { float near = smoothstep(0.55, 0.10, R - sh), a = abs(texture2D(skN, q * 0.8 + 0.63).r - 0.5), b = abs(texture2D(skN, q.yx * 1.9 + 0.15).a - 0.52), s = abs(R - sh - 0.09 - 0.10 * (texture2D(skN, q * 1.3).r - 0.5)); c = mix(c, vec3(0.085, 0.115, 0.145), max(max(smoothstep(0.0060, 0.0025, a) * smoothstep(0.50, 0.62, texture2D(skN, q * 0.45 + 0.8).r), smoothstep(0.010, 0.004, b) * near * step(0.42, texture2D(skN, q * 0.7 + 0.2).r)), smoothstep(0.014, 0.006, s) * 0.8) * 0.75); vec2 h = floor(q * 90.0); float tn = smoothstep(0.42, 0.06, R - sh) * smoothstep(0.15, 0.7, m.x * 0.75 - m.y * 0.8) + 0.5 * smoothstep(0.14, 0.03, R - sh); c += vec3(1.5, 0.98, 0.48) * step(1.0 - 0.34 * tn, hash(h)) * pow(hash(h + 5.0), 2.0) * (1.0 - in1) * (1.0 - smoothstep(0.15, 0.4, length(fract(q * 90.0) - 0.5 - (vec2(hash(h + 1.7), hash(h + 4.3)) - 0.5) * 0.7))); }
  vec3 wt = mix(vec3(0.026, 0.060, 0.076), vec3(0.045, 0.092, 0.108), smoothstep(0.9, 0.1, R) + 0.4 * (texture2D(skN, q * vec2(2.0, 9.0)).b - 0.5));
  // the comet in it, drawn from shore to shore
  { float x = m.x, y = m.y - (-0.10 + 0.52 * x - 0.24 * x * x), go = -1.1 + 2.3 * smoothstep(0.0, 0.62, k), on = smoothstep(go, go - 0.18, x) * smoothstep(-1.10, -0.55, x) * smoothstep(1.02, 0.40, x), wd = 0.020 + 0.055 * clamp(0.5 + 0.5 * x, 0.0, 1.2), rip = 0.65 + 0.7 * texture2D(skN, vec2(q.x * 7.0, q.y * 26.0 + fB.w * 0.03)).b; wt += on * (vec3(0.22, 0.75, 0.95) * exp(-abs(y) / wd * 1.7) * rip * 0.80 + vec3(0.02, 0.17, 0.32) * exp(-abs(y) / (wd * 3.0)) + vec3(0.40, 0.16, 0.55) * exp(-abs(y - wd * 1.6) / (wd * 0.8)) * smoothstep(-0.1, 0.8, x) * 0.5);
    vec2 g = q * vec2(150.0, 260.0), i = floor(g); wt += vec3(0.6, 0.9, 1.05) * on * step(0.86, hash(i + floor(fB.w * 5.0))) * (1.0 - smoothstep(0.15, 0.42, length(fract(g) - 0.5 - (vec2(hash(i + 1.3), hash(i + 4.1)) - 0.5) * 0.5))) * exp(-abs(y + wd * 1.4) / wd) * 0.45; }
  c = mix(c, wt, in1); c += vec3(0.03, 0.055, 0.065) * smoothstep(0.022, 0.0, abs(R - sh)) * 0.6;
  // the piece, last seen as a red glow over the water's middle
  { vec2 H = mix(vec2(0.10, 1.10), vec2(0.0, 0.47), smoothstep(0.55, 1.0, k)); float t, D = seg(p, H + (H - vec2(0.0, 0.47)) * 1.2 + vec2(0.03, 0.22) * (1.0 - smoothstep(0.9, 1.0, k)), H, t), on = smoothstep(0.55, 0.62, k); c += on * (vec3(1.7, 0.9, 0.6) * exp(-D / 0.0030) * t * 1.6 + vec3(1.3, 0.22, 0.14) * exp(-D / 0.014) * t * 0.7 + vec3(1.8, 0.6, 0.35) * exp(-length(p - H) / 0.010) * 2.0); }
  // clouds between us and it, coming up past us
  for (int i = 0; i < 2; i++) { float f = float(i), zz = mix(1.5 - 0.45 * f, 0.45 - 0.12 * f, k); vec2 P = (p - vec2(0.0, 0.47)) * zz * (1.5 + f) + vec2(0.37 + 0.5 * f, 0.11 + 0.3 * f); float a = torn(P * vec2(0.9, 1.35), 0.60 + 0.10 * f + 0.25 * smoothstep(0.2, 0.7, abs(p.y - 0.47))) - 0.30 * in1 * (1.0 - f * 0.4), l = clamp(0.5 + (a - torn(P * vec2(0.9, 1.35) + vec2(-0.03, 0.05), 0.60 + 0.10 * f) ) * 1.4, 0.0, 1.0); c = mix(c, mix(vec3(0.036, 0.066, 0.100), vec3(0.150, 0.235, 0.310), l), smoothstep(0.0, 0.16, a) * (0.92 - 0.3 * f) * (1.0 - 0.6 * f * k)); }
  return c;
}
void main() {
  float asp = clamp(fwidth(v.y) / max(fwidth(v.x), 1e-6), 0.3, 3.0), w = min(asp, 1.78); vec2 p = vec2((v.x - 0.5) * asp, v.y); vec3 c; float a = 1.0;
  if (fA.y > 0.0 && fA.z <= 0.0) c = under(p, w, fA.y); else if (fA.z > 0.0) c = lake(p, w, fA.z); else c = above(p, w, fA.x);
  // cloud over all of it, thick and near: the changes happen in there
  float m = max(fB.y, fB.z); if (m > 0.0) { vec2 P = (p - vec2(0.0, 0.5)) * 0.55 + vec2(0.0, fB.w * -0.55); float n = torn(P, 1.0) * 0.5 + 0.55 * texture2D(skN, P * 0.5).r, on = smoothstep(1.02 - 1.55 * m, 1.45 - 1.55 * m, n + 0.25); vec3 q = fB.y > fB.z ? mix(vec3(0.34, 0.24, 0.36), vec3(0.95, 0.72, 0.62), smoothstep(0.35, 0.95, n)) : mix(vec3(0.055, 0.080, 0.140), vec3(0.20, 0.27, 0.40), smoothstep(0.35, 0.95, n)); c = mix(c, q, on); }
  if (fB.x < 1.0) { vec2 P = p * vec2(0.8, 0.9) + vec2(0.2, -fB.w * 0.25); float n = torn(P, 0.9); a = smoothstep(0.0, 0.18, n * 0.35 + v.y * 0.75 - 1.05 + 2.1 * fB.x); c = mix(mix(vec3(0.10, 0.16, 0.22), vec3(0.34, 0.42, 0.55), smoothstep(0.0, 0.6, n)), c, smoothstep(0.55, 1.0, fB.x)); }
  c = mix(c, vec3(3.0), fA.w * fA.w); gl_FragColor = vec4(c, a);
}`;

export function fall(W, { from, pierce, lake, hit, to }) {
  const A = held(new THREE.Vector4()), B = held(new THREE.Vector4()), m = new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.AlwaysDepth, fog: false, uniforms: { ...skyUniforms(), fA: { value: A }, fB: { value: B } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, -0.999, 1.0); }', fragmentShader: PAINT });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.name = 'the piece that falls'; o.frustumCulled = false; o.renderOrder = 60; o.castShadow = o.receiveShadow = false; o.userData.keep = true; W.add(o, 0, 0);
  const bump = (b, at) => clamp(1 - Math.abs(b - at) / (0.42 * K)), part = (b, x, y) => clamp((b - x) / (y - x));
  W.each((b, dt, t) => { const on = b > from && b < to; if (o.visible !== on) o.visible = on; if (!on) return; m.blending = b > from + K ? THREE.NoBlending : THREE.NormalBlending;
    A.set(part(b, from + 0.4 * K, pierce), b > pierce ? Math.max(1e-3, part(b, pierce, lake)) : 0, b > lake ? Math.max(1e-3, part(b, lake, hit)) : 0, smooth((b - hit) / (0.55 * (to - hit)))); B.set(smooth((b - from) / K), smooth(bump(b, pierce)), smooth(bump(b, lake)), (b - from) * 0.6); });
  return o;
}
