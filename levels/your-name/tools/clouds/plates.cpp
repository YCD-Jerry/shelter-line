// The three great clouds of the first picture of the story (ch1/level/p_fall.js): a sea of cloud with the last sun on it, the
// underside of that layer, and a second sea at dusk. Reckoned slowly and once, as pictures seen from one place; in the game each is laid on
// a level at its own height, so it moves as it should when the camera sinks. What is kept is light, not paint: plates.py gives the colours.
//   g++ -O3 -march=native -ffast-math -fopenmp plates.cpp -o plates
//   plates SCENE W OUT          SCENE: day brow under plug heap night scraps; W: how wide, in pixels. OUT: raw floats: H rows of W times 6 numbers:
//                               how much cloud, light of the sun, light of the sky, light from below, how far off (km), how high in its layer
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
using namespace std;
typedef float F;
const F PI = 3.14159265f;
struct V { F x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator*(V a, F k) { return {a.x * k, a.y * k, a.z * k}; }
static inline F clampf(F x, F a = 0, F b = 1) { return x < a ? a : x > b ? b : x; }
static inline F mixf(F a, F b, F k) { return a + (b - a) * k; }
static inline F smooth(F a, F b, F x) { x = clampf((x - a) / (b - a)); return x * x * (3 - 2 * x); }
static inline uint32_t mix3(int x, int y, int z) { uint32_t h = x * 374761393u + y * 668265263u + z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; h *= 2246822519u; return h ^ (h >> 13); }
static inline F u01(uint32_t h) { return (h >> 8) * (1.0f / 16777216.0f); }

// soft noise in the plane and in space, about 0, -1..1
static F soft2(F x, F y, int s) { F a = floorf(x), b = floorf(y), u = x - a, v = y - b; int i = a, j = b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); auto h = [&](int p, int q) { return u01(mix3(i + p, j + q, s)) * 2 - 1; }; return mixf(mixf(h(0, 0), h(1, 0), u), mixf(h(0, 1), h(1, 1), u), v); }
static F soft3(V p, int s) { F a = floorf(p.x), b = floorf(p.y), c = floorf(p.z), u = p.x - a, v = p.y - b, w = p.z - c; int i = a, j = b, k = c; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); auto h = [&](int x, int y, int z) { return u01(mix3(i + x, j + y, (k + z) * 7919 + s)) * 2 - 1; };
  return mixf(mixf(mixf(h(0, 0, 0), h(1, 0, 0), u), mixf(h(0, 1, 0), h(1, 1, 0), u), v), mixf(mixf(h(0, 0, 1), h(1, 0, 1), u), mixf(h(0, 1, 1), h(1, 1, 1), u), v), w); }
// round heads side by side: each cell has one, of its own size; what is seen is the highest at a spot. 0 between them, 1 on the largest
static F heads2(F x, F y, int s) { int a = (int)floorf(x), b = (int)floorf(y); F m = 0; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { uint32_t h = mix3(a + i, b + j, s); F u = a + i + u01(h) - x, v = b + j + u01(h * 1664525u + 1013904223u) - y, R = 0.62f + 0.42f * u01(h * 22695477u + 1u), q = 1 - (u * u + v * v) / (R * R); if (q > 0) m = max(m, sqrtf(q) * R); } return m; }
static F heads3(V p, int s) { int a = (int)floorf(p.x), b = (int)floorf(p.y), c = (int)floorf(p.z); F m = 9; for (int k = -1; k < 2; k++) for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { uint32_t h = mix3(a + i, b + j, (c + k) * 7919 + s); F u = a + i + u01(h) - p.x, v = b + j + u01(h * 1664525u + 1013904223u) - p.y, w = c + k + u01(h * 22695477u + 1u) - p.z; m = min(m, u * u + v * v + w * w); } F q = 1 - m / 0.72f; return q > 0 ? sqrtf(q) : 0; }

// ---------------------------------------------------------------- the layers. All in metres; the camera stands over x = z = 0 and looks along +z, the height 0 is the middle of the layer
struct Scene { F eye, az0, az1, el0, el1; V sun; F far, step, sigma, edge; int kind; F sunK; };
static Scene S;
static F warpx(F x, F z, F s) { return s * soft2(x / (s * 5), z / (s * 5), 91); }
static F warpz(F x, F z, F s) { return s * soft2(x / (s * 5), z / (s * 5), 17); }
// how high the top of a sea lies over a spot, without what is fine; lod: how large the smallest thing is that can be seen from here
struct Sea { F wide, row, tall, small; int seed; };
static F top(const Sea& q, F x, F z, F lod) {
  F X = x + warpx(x, z, q.wide * 0.5f), Z = (z + warpz(x, z, q.wide * 0.5f)) / q.row, w = q.wide;
  F field = 0.5f + 0.5f * soft2(x / (w * 5.2f), z / (w * 3.4f), q.seed + 1), roll = 0.5f + 0.5f * soft2(x / (w * 13), z / (w * 5), q.seed + 2);
  F h = heads2(X / (w * 1.7f), Z / (w * 1.7f), q.seed + 3) * 0.62f * (0.25f + 1.1f * field) + heads2(X / w, Z / w, q.seed + 4) * 0.40f * (0.5f + 0.7f * roll);
  if (lod < w * 0.5f) h += heads2(X / (w * 0.43f), Z / (w * 0.43f), q.seed + 5) * 0.20f * (0.4f + h);
  if (lod < w * 0.2f) h += heads2(X / (w * 0.19f), Z / (w * 0.19f), q.seed + 6) * 0.095f * (0.4f + h);
  return h * q.tall + (roll - 0.5f) * q.tall * 0.35f;
}
static Sea A, B; static F HOLE[8][4]; static int holes = 0; static F torn = 0;
static F gap(F x, F z) { F g = -1; for (int i = 0; i < holes; i++) { F u = (x - HOLE[i][0]) / HOLE[i][2], v = (z - HOLE[i][1]) / HOLE[i][3], n = 0.55f * soft2(x / 1500, z / 640, 5) + 0.34f * soft2(x / 560, z / 260, 6) + 0.16f * soft2(x / 200, z / 120, 8); g = max(g, 1 - sqrtf(u * u + v * v) + n); } if (torn > 0) g = max(g, 1.1f * soft2(x / 2600, z / 900, 611) + 0.55f * soft2(x / 900, z / 420, 612) + 0.25f * soft2(x / 330, z / 190, 13) + torn); return g; }
// what the piece has dragged out of the underside: a plug of cloud that hangs down and is torn into strips at its end. 200 m wide, from 0 down to -330
static F plug(V p, F lod) {
  const F y = -p.y / 330; if (y < -0.35f || y > 1.25f) return 0; const F d = hypotf(p.x, p.z), a = atan2f(p.x, p.z) + 1.1f * y + 0.5f * soft2(y * 3, 1, 60), u = cosf(a), v = sinf(a);
  const F R0 = 105 * (y < 0 ? 1 + 5 * y * y : powf(max(0.0f, 1 - 0.86f * y), 0.95f)), rag = soft3({u * 1.3f, y * 1.4f, v * 1.3f}, 61), strip = smooth(0.30f, 0.95f, y) * (0.9f * soft3({u * 1.9f, y * 0.8f, v * 1.9f}, 62) + 0.6f * soft3({u * 4, y * 1.5f, v * 4}, 63) - 0.12f);
  F f = 26 * (heads3({p.x / 46, p.y / 80, p.z / 46}, 64) - 0.45f) + 12 * (heads3({p.x / 20, p.y / 38, p.z / 20}, 65) - 0.45f) + 6 * soft3({p.x / 8, p.y / 17, p.z / 8}, 66); f *= 1 - 0.45f * y;
  return clampf((R0 * (1 + 0.30f * rag) + f + 80 * strip - 70 * smooth(0.85f, 1.25f, y) - d) / 9); }
// one great heap of fair weather, five kilometres high: balls on balls, the lower ones broad, the upper ones piled into a leaning head. In kilometres / 1000
static vector<array<F, 4>> BALL;
static void heap(int n, int seed) { auto h = [&](int i, int k) { return u01(mix3(i, k, seed)); }; for (int i = 0; i < n; i++) { const F k = powf((i + 0.5f) / n, 0.8f), a = h(i, 1) * 2 * PI, wide = 1750 * (1 - 0.62f * powf(k, 1.6f)) * (0.8f + 0.4f * h(i, 2)), R = (1150 - 640 * k) * (0.62f + 0.6f * h(i, 3)); BALL.push_back({wide * cosf(a) + 420 * k * k + 300 * sinf(k * 7), -2300 + 4300 * k + 200 * h(i, 4), wide * 0.8f * sinf(a), R}); } }
static F tower(V p, F lod) { const F Z = p.z - 9000; F m = -1e9f; for (auto& b : BALL) { const F u = p.x - b[0], v = p.y - b[1], w = Z - b[2], q = u * u + v * v * 1.15f + w * w, lim = b[3] + 900; if (q > lim * lim) continue; m = max(m, b[3] - sqrtf(q)); } if (m < -420) return m > -1e8f ? m + 320 : -500; if (m > 480) return 1;
  V w = p + V{140 * soft3(p * (1 / 520.0f), 81), 110 * soft3(p * (1 / 520.0f), 82), 140 * soft3(p * (1 / 520.0f), 83)}; F f = 330 * (heads3(w * (1 / 640.0f), 84) - 0.45f); if (lod < 200) f += 165 * (heads3(w * (1 / 300.0f), 85) - 0.45f); if (lod < 90) f += 78 * (heads3(w * (1 / 135.0f), 86) - 0.45f); if (lod < 45) f += 34 * (heads3(w * (1 / 58.0f), 87) - 0.45f); if (lod < 22) f += 14 * (heads3(w * (1 / 25.0f), 88) - 0.45f);
  return clampf((m + f) / (34 + 90 * max(0.0f, soft3(p * (1 / 900.0f), 89)))); }
// how thick the cloud is at a place, 0..1; lod: see top
static F field(V p, F lod) {
  if (S.kind == 3) return plug(p, lod); if (S.kind == 4) return tower(p, lod);
  if (S.kind == 2) {        // the underside: long low rolls hanging down, one row behind the other, torn at their lower edge
    F x = p.x + warpx(p.x, p.z, 700), z = p.z + warpz(p.x, p.z, 500), r = heads2(x / 5200, z / 1500, 31) * 0.55f + heads2(x / 2300, z / 760, 32) * 0.30f, f = 0; if (lod < 260) r += heads2(x / 900, z / 380, 33) * 0.14f; if (lod < 110) r += heads2(x / 340, z / 170, 34) * 0.06f;
    F h = -r * 620 * (0.45f + 0.55f * (0.5f + 0.5f * soft2(x / 9000, z / 5200, 35))), e = p.y - h; if (e > 400) return 1; if (e < -160) return 0;
    if (lod < 130) f += 46 * soft3({p.x / 420, p.y / 120, p.z / 260}, 36); if (lod < 60) f += 22 * soft3({p.x / 160, p.y / 60, p.z / 110}, 37); if (lod < 26) f += 10 * soft3({p.x / 62, p.y / 30, p.z / 46}, 38);
    F ed = S.edge * (1 + 1.3f * max(0.0f, soft2(x / 1700, z / 1100, 39)) * 2); return clampf((e + f) / ed);
  }
  const Sea& q = A; F h = top(q, p.x, p.z, lod); if (holes) { const F g = gap(p.x, p.z); if (g > -1.1f) h = mixf(h, -330, 0.5f * smooth(-1.1f, 0.1f, g) + 0.5f * smooth(-0.35f, 0.10f, g)); } const F e = h - p.y, rim = q.small * 0.46f; if (e > rim + S.edge * 7 + lod && (!holes || p.y > 60)) return 1; if (e < -rim) return e + rim;
  F s = q.small, f = 0; V w = {p.x + s * 0.5f * soft3(p * (1 / (s * 2.2f)), 71), p.y + s * 0.4f * soft3(p * (1 / (s * 2.2f)), 72), p.z + s * 0.5f * soft3(p * (1 / (s * 2.2f)), 73)};
  F up = smooth(0.0f, q.tall * 0.8f, h);
  if (lod < s * 0.8f) f += s * 0.42f * (heads3(w * (1 / s), 51) - 0.45f); if (lod < s * 0.35f) f += s * 0.20f * (heads3(w * (2.3f / s), 52) - 0.45f); if (lod < s * 0.15f) f += s * 0.09f * (heads3(w * (5.1f / s), 53) - 0.45f); if (lod < s * 0.07f) f += s * 0.035f * (heads3(w * (11.7f / s), 54) - 0.45f);
  F ed = S.edge * (1 + 3.0f * (1 - up) + 1.6f * max(0.0f, soft2(p.x / (s * 5), p.z / (s * 5), 55))) + lod * 0.5f, d = (e + f * (0.35f + 0.65f * up)) / ed;
  return clampf(d) * (holes ? smooth(-70, 40, p.y + 60 * soft2(p.x / 300, p.z / 300, 57)) : 1);      // (over a gap a cloud has a foot, not a wall)
}

static inline F dens(V p, F lod) { return max(0.0f, field(p, lod)); }       // (field: below 0, how far it is to the next cloud, about)
int main(int n, char** a) {
  const string name = a[1]; const int W = atoi(a[2]); const bool quick = getenv("QUICK");
  const F deg = PI / 180; auto sun = [&](F az, F el) { return V{cosf(el * deg) * sinf(az * deg), sinf(el * deg), cosf(el * deg) * cosf(az * deg)}; };
  if (name == "day") { S = {2700, -50, 50, -40, 1.2f, sun(-7, 5.0f), 90000, 1, 0.050f, 26, 1, 1}; A = {720, 0.60f, 520, 140, 100}; }
  else if (name == "under") { S = {-1500, -50, 50, 3, 50, sun(3, 1.0f), 60000, 1, 0.012f, 90, 2, 1}; }
  else if (name == "night") { S = {1700, -52, 52, -58, 1.2f, sun(38, 11.0f), 90000, 1, 0.045f, 30, 1, 1}; A = {760, 0.85f, 360, 150, 300}; const F H[][4] = {{900, 4200, 2300, 1500}, {3000, 6400, 2600, 1300}, {-900, 2300, 900, 520}, {5200, 9800, 3600, 1500}}; for (auto& h : H) memcpy(HOLE[holes++], h, 16); }
  // what lies over the land round the lake: scraps with a wide opening over the water
  else if (name == "scraps") { S = {2300, -50, 50, -66, -6, sun(30, 26.0f), 60000, 1, 0.040f, 34, 1, 1}; A = {430, 0.8f, 330, 130, 410}; const F H[][4] = {{-300, 2250, 1750, 1000}}; for (auto& h : H) memcpy(HOLE[holes++], h, 16); torn = 0.07f; }
  // what comes up close before one goes in: the nearest heaps alone, seen from just over them
  else if (name == "brow") { S = {2150, -50, 50, -46, 3, sun(-7, 6.0f), 7600, 1, 0.050f, 20, 1, 1}; A = {1500, 0.80f, 1040, 230, 778}; }
  else if (name == "plug") { S = {-150, -14, 14, -22, 14, sun(-60, 14.0f), 1200, 1, 0.030f, 9, 3, 1}; A = {100, 1, 60, 60, 0}; }
  else if (name == "heap") { S = {0, -23, 23, -22, 24, sun(-120, 24.0f), 13000, 1, 0.016f, 40, 4, 1}; A = {100, 1, 2600, 260, 0}; heap(74, 5); }
  else return 1;
  const F px = (S.az1 - S.az0) * deg / W; const int H = (int)lroundf((S.el1 - S.el0) * deg / px), SS = quick ? 1 : 2; vector<F> out((size_t)W * H * 6, 0); const bool below = S.kind == 2; const F lo = below ? -760 : S.kind == 4 ? -3600 : S.kind == 3 ? -430 : -120, hi = below ? 260 : S.kind == 4 ? 3600 : S.kind == 3 ? 110 : A.tall * 1.95f;
#pragma omp parallel for schedule(dynamic)
  for (int j = 0; j < H; j++) for (int i = 0; i < W; i++) { F* o = &out[((size_t)j * W + i) * 6];
    for (int k = 0; k < SS * SS; k++) {
      const F az = S.az0 * deg + (i + (k % SS + 0.5f) / SS) * px, el = S.el1 * deg - (j + (k / SS + 0.5f) / SS) * px; const V d = {sinf(az) * cosf(el), sinf(el), cosf(az) * cosf(el)}, e = {0, S.eye, S.kind == 3 ? -620.0f : 0.0f};
      F t0 = S.kind == 4 ? 5600 : S.kind == 3 ? 420 : fabsf(d.y) < 1e-6f ? 0 : S.eye < hi && !below ? 0 : ((below ? lo : hi) - S.eye) / d.y, t1 = S.kind == 4 ? 12400 : S.kind == 3 ? 820 : ((below ? hi : lo) - S.eye) / d.y; if (t0 < 0) continue; if (t1 < 0 || t1 > S.far) t1 = S.far; if (t0 > S.far) continue;
      F T = 1, Q = 0, C[4] = {0, 0, 0, 0}, t = t0 * (1 + 0); const F jit = u01(mix3(i, j, k)); bool first = true;
      while (t < t1 && T > 0.01f) { const F lod = max(t * px * (quick ? 1.4f : 0.7f), 1.0f), st = max(lod * 1.4f, (below ? 26.0f : A.small * (quick ? 0.10f : 0.055f))) ; if (first) { t += jit * st; first = false; } 
        const V p = e + d * t; F m = field(p, lod); if (m < 0) { t += max(st, -0.55f * m); continue; } if (name[0] == 'b') m *= smooth(7200, 5400, t); if (m > 0) { const F w = T * (1 - expf(-m * S.sigma * st));
          // the sun: straight through, and what has been thrown about on the way
          F s = 0, L = 14, q = 8; for (int g = 0; g < 9; g++) { const F l = q + (0.3f + 0.4f * jit) * L; s += dens(p + S.sun * l, max(lod, L * 0.35f)) * L; q += L; L *= 1.62f; } s *= S.sigma;
          const F sl = 0.55f * expf(-s) + 0.28f * expf(-0.30f * s) + 0.17f * expf(-0.08f * s);
          // the sky over it (or, for the underside, the light that comes from under it), and the light that comes up between
          F v = 0, z = 0; for (int g = 0; g < 4; g++) { const F r = below ? (g + 0.6f) * 70 : A.tall * (0.10f + 0.16f * g), c = r * 1.3f * (g % 2 ? 1 : -1); v += dens(p + V{c, below ? -r : r, g < 2 ? c : -c}, max(lod, r * 0.4f)); } v /= 4; { const V y = below ? V{-0.45f, -0.62f, -0.64f} : V{-0.42f, 0.66f, -0.62f}; F b = 0, q = 5, L = below ? 30 : 11; for (int g = 0; g < 6; g++) { b += dens(p + y * (q + 0.5f * L), max(lod, L * 0.35f)) * L; q += L; L *= 1.6f; } v = 1 - (0.45f * expf(-b * S.sigma) + 0.55f * expf(-0.16f * b * S.sigma)) * (1 - 0.6f * v); } z = clampf((p.y - (below ? -500 : 0)) / (below ? 600 : A.tall));
          C[0] += w * sl; C[1] += w * (1 - v); C[2] += w * z; Q += w * t; T -= w; }
        else if (!below && S.kind < 3) { const F over = p.y - (A.tall * 1.8f); if (over > 0 && d.y < 0) { t += max(st, over / -d.y * 0.8f); continue; } }
        t += st; }
      const F al = 1 - T; o[0] += al; o[1] += C[0]; o[2] += C[1]; o[3] += C[2]; o[4] += Q / 1000;
    }
    for (int c = 0; c < 6; c++) o[c] /= SS * SS; if (o[0] > 1e-3f) for (int c = 1; c < 5; c++) o[c] /= o[0]; }
  FILE* f = fopen(a[3], "wb"); fwrite(out.data(), 4, out.size(), f); fclose(f); printf("%d %d\n", W, H);
}
