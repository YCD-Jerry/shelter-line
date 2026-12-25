// The clouds of the sky, made once and kept as pictures. They are shapes in space, not paint: heaps grown out of lobes on
// lobes over a flat foot, each at its own distance, with light sent through them from several sides. What is kept is how much
// of the light from each side reaches the eye, so one picture does for any sun: skies.js mixes the sides for the hour.
//
//   g++ -O3 -march=native -ffast-math -fopenmp clouds.cpp -o clouds
//   clouds heaps LIST W H LOW HIGH OUT   heaps that stand on the horizon: a strip that runs 120 degrees round the sky and joins itself at its ends, from LOW to HIGH degrees
//   clouds over LIST W H OUT             a broken layer over us, as wide, 3..63 degrees high
//   clouds ice N OUT                     threads of ice, a square that tiles
//   clouds sea N OUT                     the top of a sea of cloud from above, a square that tiles
//   clouds puffs LIST N OUT              heaps and scraps by themselves, seen from the side: eight squares of N, four in a row
// LIST for heaps, one a line: kind (tower fair bank rag)  azimuth  distance  foot  width  height  depth  seed  turn
// LIST for puffs, one a line: kind (tower fair rag head wisp)  width  height  depth  seed
// LIST for over, one field a line: azimuth  distance  half its length  half its width  how it lies  turn           degrees and metres
// (turn: 1 the first to come when a clear sky fills, 0 the last)
// OUT: raw bytes, seven planes one after the other, top row first: how much cloud, light from above, from the right, from the
// left, from behind it, from the viewer's side (over: how far off it is, by which whole.py tells one cloud from the next; puffs: from below), its turn. QUICK=1 before the command: a coarse draft
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>
using namespace std;
typedef float F;
const F PI = 3.14159265f;

struct V { F x, y, z; };
static inline V operator+(V a, V b) { return {a.x + b.x, a.y + b.y, a.z + b.z}; }
static inline V operator-(V a, V b) { return {a.x - b.x, a.y - b.y, a.z - b.z}; }
static inline V operator*(V a, F k) { return {a.x * k, a.y * k, a.z * k}; }
static inline F dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline F len(V a) { return sqrtf(dot(a, a)); }
static inline F clampf(F x, F a = 0, F b = 1) { return x < a ? a : x > b ? b : x; }
static inline F mixf(F a, F b, F k) { return a + (b - a) * k; }
static inline F smooth(F a, F b, F x) { x = clampf((x - a) / (b - a)); return x * x * (3 - 2 * x); }
struct Rng {
  uint32_t s;
  explicit Rng(uint32_t k) : s(k * 2654435761u + 12345u) { for (int i = 0; i < 4; i++) (*this)(); }
  F operator()() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (s >> 8) * (1.0f / 16777216.0f); }
  F in(F a, F b) { return a + (b - a) * (*this)(); }
  F bell() { return ((*this)() + (*this)() + (*this)()) / 1.5f - 1; }
};

// ---------------------------------------------------------------- noise, kept in blocks that tile
const int N = 128;
struct Block {
  vector<F> d = vector<F>(N * N * N);
  F at(V p) const {
    F X = (p.x - floorf(p.x)) * N, Y = (p.y - floorf(p.y)) * N, Z = (p.z - floorf(p.z)) * N;
    int i = (int)X, j = (int)Y, k = (int)Z; F u = X - i, v = Y - j, w = Z - k;
    i &= N - 1; j &= N - 1; k &= N - 1; int I = (i + 1) & (N - 1), J = ((j + 1) & (N - 1)) * N, K = ((k + 1) & (N - 1)) * N * N; j *= N; k *= N * N;
    const F* q = d.data();
    return mixf(mixf(mixf(q[k + j + i], q[k + j + I], u), mixf(q[k + J + i], q[k + J + I], u), v), mixf(mixf(q[K + j + i], q[K + j + I], u), mixf(q[K + J + i], q[K + J + I], u), v), w);
  }
};
// billows: 1 in the middle of a cell, 0 far from any; c cells to a side
static void billows(Block& B, int c, uint32_t seed) {
  vector<V> P(c * c * c); Rng r(seed); for (auto& p : P) p = {r(), r(), r()};
#pragma omp parallel for
  for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) {
    V p = {(i + 0.5f) * c / N, (j + 0.5f) * c / N, (k + 0.5f) * c / N}; int a = (int)p.x, b = (int)p.y, e = (int)p.z; F m = 9;
    for (int z = -1; z < 2; z++) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
      V q = P[(((e + z + c) % c) * c + (b + y + c) % c) * c + (a + x + c) % c], o = {a + x + q.x - p.x, b + y + q.y - p.y, e + z + q.z - p.z}; m = min(m, dot(o, o));
    }
    B.d[(k * N + j) * N + i] = 1 - min(1.0f, sqrtf(m));
  }
}
// soft noise about 0, in octaves
static void soft(Block& B, int c, int oct, uint32_t seed) {
  fill(B.d.begin(), B.d.end(), 0.0f); F k0 = 1, sum = 0;
  for (int o = 0; o < oct; o++, c *= 2, k0 *= 0.5f) {
    vector<F> g(c * c * c); Rng r(seed + o * 7); for (auto& x : g) x = r() * 2 - 1; sum += k0;
#pragma omp parallel for
    for (int k = 0; k < N; k++) for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) {
      F X = (F)i * c / N, Y = (F)j * c / N, Z = (F)k * c / N; int a = (int)X, b = (int)Y, e = (int)Z; F u = X - a, v = Y - b, w = Z - e;
      u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
      auto h = [&](int x, int y, int z) { return g[(((e + z) % c) * c + (b + y) % c) * c + (a + x) % c]; };
      B.d[(k * N + j) * N + i] += k0 * mixf(mixf(mixf(h(0, 0, 0), h(1, 0, 0), u), mixf(h(0, 1, 0), h(1, 1, 0), u), v), mixf(mixf(h(0, 0, 1), h(1, 0, 1), u), mixf(h(0, 1, 1), h(1, 1, 1), u), v), w);
    }
  }
  for (auto& x : B.d) x /= sum;
}
static Block B1, B2, S1, S2;
static void noises() { billows(B1, 4, 11); billows(B2, 9, 23); soft(S1, 4, 3, 5); soft(S2, 6, 4, 41); }
static inline V turn(V p, F c, F s, F d, F t) { V q = {c * p.x - s * p.z, p.y, s * p.x + c * p.z}; return {q.x, d * q.y - t * q.z, t * q.y + d * q.z}; }

// ---------------------------------------------------------------- one heap
enum { TOWER, FAIR, BANK, RAG, HEAD, WISP };      // (head: round all over, what stands out of a sea of cloud; wisp: torn, blown thin; both without a foot)
struct Heap { int kind; F az, dist, base, w, h, d; uint32_t seed; F turn; };
struct Ball { V c; F r; };
// lobes on lobes: a few turrets over a wide foot, the tallest near the middle, each narrower towards its head; bulges on each of
// them, smaller ones on those. (A bank is grown short and round and pulled out sideways afterwards: Body, wide)
static vector<Ball> grow(const Heap& q, F wide) {
  Rng r(q.seed); vector<Ball> A, C, D; const F w = q.w / wide, d = q.d / wide;
  auto bulge = [&](const vector<Ball>& from, int n, F lo, F hi, F up, vector<Ball>& out) {
    for (auto& a : from) for (int i = 0; i < n; i++) { F t = r() * 2 * PI, y = mixf(-0.30f, 1, powf(r(), up)), s = sqrtf(max(0.0f, 1 - y * y)), R = a.r * r.in(lo, hi); out.push_back({a.c + V{cosf(t) * s, y, sinf(t) * s} * (a.r * 0.84f), R}); }
  };
  if (q.kind == HEAD) {
    const F peak = r.in(-0.16f, 0.16f); A.push_back({{peak * w * 0.4f, q.h * 0.34f, 0}, q.h * 0.38f});
    for (int i = 0, n = 13; i < n; i++) { const F u = clampf((i + r()) / n - 0.5f, -0.46f, 0.46f), e = powf(max(0.0f, 1 - powf(fabsf(u - peak) / 0.62f, 1.4f)), 0.8f), R = q.h * r.in(0.17f, 0.30f) * (0.55f + 0.45f * e); A.push_back({{u * w * 0.80f, max(R * 0.4f, q.h * (0.10f + (0.72f - 0.30f * r()) * e) - R * 0.5f), r.bell() * 0.36f * d}, R}); if (i % 2) A.push_back({{u * w * 0.84f, q.h * 0.16f, r.bell() * 0.42f * d}, q.h * r.in(0.20f, 0.30f)}); }
    bulge(A, 7, 0.30f, 0.56f, 0.75f, C); bulge(C, 4, 0.30f, 0.54f, 0.75f, D);
  } else if (q.kind == WISP) {
    const F lean = r.in(-0.30f, 0.30f); for (int i = 0, n = 9 + r() * 5; i < n; i++) { const F u = r.in(-0.5f, 0.5f), e = sqrtf(max(0.04f, 1 - 4 * u * u)), R = q.h * r.in(0.13f, 0.30f) * (0.4f + 0.6f * e); A.push_back({{u * w * 0.88f, q.h * (0.5f + lean * u * 1.6f + 0.42f * (r() - 0.5f) * e), r.bell() * 0.40f * d}, R}); }
    bulge(A, 5, 0.30f, 0.62f, 1.0f, C); bulge(C, 3, 0.30f, 0.56f, 1.0f, D);
  } else if (q.kind == RAG) {
    for (int i = 0, n = 5 + r() * 4; i < n; i++) { F x = r.bell() * 0.46f * w, e = sqrtf(max(0.05f, 1 - powf(2 * x / w, 2))), R = q.h * r.in(0.30f, 0.56f) * e; A.push_back({{x, R * r.in(0.5f, 0.9f), r.bell() * 0.42f * d}, R}); }
    bulge(A, 5, 0.36f, 0.62f, 0.9f, C); bulge(C, 3, 0.34f, 0.56f, 0.9f, D);
  } else if (q.kind == BANK) {
    for (int i = 0, n = 26 + r() * 10; i < n; i++) { F u = r.in(-0.5f, 0.5f), e = powf(max(0.0f, 1 - 4 * u * u), 0.45f), R = q.h * r.in(0.30f, 0.52f) * (0.35f + 0.65f * e); A.push_back({{u * w, R * r.in(0.5f, 0.95f), r.bell() * 0.5f * d}, R}); }
    bulge(A, 4, 0.32f, 0.58f, 0.7f, C); bulge(C, 3, 0.32f, 0.54f, 0.7f, D);
  } else {
    const bool tall = q.kind == TOWER; const int n = tall ? 5 + r() * 3 : 3 + r() * 3; const F peak = r.in(-0.13f, 0.13f); F side = r() < 0.5f ? -1 : 1;
    for (int i = 0; i < n; i++, side = -side) {
      F u = i ? clampf(peak + side * r.in(0.10f, 0.36f), -0.42f, 0.42f) : peak, z = i ? r.bell() * 0.36f * d : 0, e = 1 - powf(fabsf(u - peak) / 0.50f, 0.85f), hh = q.h * (i ? clampf(e * r.in(0.80f, 1.25f), 0.20f, 0.86f) : 1), R0 = min(w * r.in(0.13f, 0.18f), hh * 0.40f), lean = r.in(-0.10f, 0.14f), x = u * w, y = R0 * 0.55f, R = R0 * 1.10f;
      for (int g = 0; g < 16; g++) { A.push_back({{x, y, z}, R}); if (y + R >= hh - 1) break; F t = clampf((y + R) / hh), R2 = R0 * mixf(1.05f, tall ? 0.50f : 0.62f, powf(t, 1.2f)) * r.in(0.84f, 1.16f), top = min(hh, y + R + R2 * r.in(0.45f, 0.95f)); if (hh - top < 0.3f * R2) top = hh; x += (lean + r.in(-0.30f, 0.30f)) * R; z += r.in(-0.25f, 0.25f) * R; y = top - R2; R = R2; }
    }
    for (int i = 0, m = tall ? 16 : 12; i < m; i++) { F u = r.in(-0.54f, 0.54f), R = w * r.in(0.035f, 0.080f) * (1.15f - fabsf(u)); A.push_back({{u * w, R * r.in(0.35f, 0.8f), r.bell() * 0.5f * d}, R}); }          // (low ones along the foot)
    bulge(A, tall ? 7 : 6, 0.30f, 0.60f, 0.70f, C); bulge(C, 4, 0.28f, 0.54f, 0.70f, D);
  }
  A.insert(A.end(), C.begin(), C.end()); A.insert(A.end(), D.begin(), D.end()); return A;
}

struct Grid {
  int nx = 0, ny = 0, nz = 0; V o{}; F s = 1; vector<F> d;
  void make(V lo, V hi, F step) { s = step; o = lo; nx = (int)ceilf((hi.x - lo.x) / s) + 1; ny = (int)ceilf((hi.y - lo.y) / s) + 1; nz = (int)ceilf((hi.z - lo.z) / s) + 1; d.assign((size_t)nx * ny * nz, 0); }
  size_t id(int i, int j, int k) const { return ((size_t)k * ny + j) * nx + i; }
  V pos(int i, int j, int k) const { return o + V{(F)i, (F)j, (F)k} * s; }
  // where a place lies between its eight neighbours; the same for every field laid on this grid
  struct At { size_t a; F u, v, w; };
  At find(V p) const { F X = clampf((p.x - o.x) / s, 0, nx - 1.001f), Y = clampf((p.y - o.y) / s, 0, ny - 1.001f), Z = clampf((p.z - o.z) / s, 0, nz - 1.001f); int i = (int)X, j = (int)Y, k = (int)Z; return {id(i, j, k), X - i, Y - j, Z - k}; }
  F get(const vector<F>& f, const At& t) const { const F *q = f.data() + t.a, *b = q + nx, *c = q + (size_t)nx * ny, *e = c + nx; return mixf(mixf(mixf(q[0], q[1], t.u), mixf(b[0], b[1], t.u), t.v), mixf(mixf(c[0], c[1], t.u), mixf(e[0], e[1], t.u), t.v), t.w); }
  F at(V p) const { return get(d, find(p)); }
};

struct Body {
  Heap q; Grid sdf; F lam, amp, edge, sigma, reach, wide; V shift;
  explicit Body(const Heap& h) : q(h), wide(h.kind == BANK ? 2.4f : 1) {
    auto L = grow(q, wide); Rng r(q.seed + 99); shift = {r() * 7, r() * 7, r() * 7}; F big = 0; for (auto& b : L) big = max(big, b.r);
    lam = q.kind == TOWER ? q.w * 0.155f : q.kind == FAIR ? q.w * 0.24f : q.kind == HEAD ? q.w * 0.22f : q.kind == WISP ? q.w * 0.26f : q.h * 0.72f;                       // how wide the largest bulges are, how far they stand out,
    amp = lam * (q.kind == WISP ? 0.62f : q.kind == RAG ? 0.42f : q.kind == BANK ? 0.30f : 0.25f);
    edge = max(q.dist * 0.0014f, lam * (q.kind == WISP ? 0.20f : q.kind == HEAD ? 0.085f : q.kind == RAG ? 0.16f : q.kind == BANK ? 0.070f : 0.035f));          // and over how many metres the cloud begins
    sigma = 1.5f / edge; reach = amp * 1.3f; V lo = {1e9, 1e9, 1e9}, hi = {-1e9, -1e9, -1e9};
    for (auto& b : L) { lo = {min(lo.x, (b.c.x - b.r) * wide), loose() ? min(lo.y, b.c.y - b.r) : 0, min(lo.z, (b.c.z - b.r) * wide)}; hi = {max(hi.x, (b.c.x + b.r) * wide), max(hi.y, b.c.y + b.r), max(hi.z, (b.c.z + b.r) * wide)}; }
    F pad = reach + edge * 2, k = big * 0.05f; lo = {lo.x - pad, loose() ? lo.y - pad : -pad * 0.6f, lo.z - pad}; hi = hi + V{pad, pad, pad}; sdf.make(lo, hi, max(hi.x - lo.x, max(hi.y - lo.y, hi.z - lo.z)) / 190);
#pragma omp parallel for schedule(dynamic)
    for (int z = 0; z < sdf.nz; z++) for (int y = 0; y < sdf.ny; y++) for (int x = 0; x < sdf.nx; x++) {
      V p = sdf.pos(x, y, z); p.x /= wide; p.z /= wide; F e = 1e9; for (auto& b : L) { F t = len(p - b.c) - b.r; if (t < e + k) { F h = max(k - fabsf(t - e), 0.0f) / k; e = min(t, e) - h * h * k * 0.25f; } } sdf.d[sdf.id(x, y, z)] = e;
    }
    if (q.kind <= FAIR) whole();
  }
  // a lump that stands by itself beside its cloud looks like a stone that lies there: only the largest piece is left. (Every place belongs to
  // the piece it is nearest to; what belongs to another one is sky)
  void whole() {
    const int X = sdf.nx, Y = sdf.ny, Z = sdf.nz; vector<int> of(sdf.d.size(), 0);
#pragma omp parallel for schedule(dynamic)
    for (int z = 0; z < Z; z++) for (int y = 0; y < Y; y++) for (int x = 0; x < X; x++) of[sdf.id(x, y, z)] = dens(sdf.pos(x, y, z), false) > 0.4f * sigma ? -1 : 0;
    vector<size_t> go; int n = 0, main = 0; size_t most = 0; auto next = [&](size_t i, auto&& f) { const int x = i % X, y = i / X % Y, z = i / X / Y; if (x) f(i - 1); if (x < X - 1) f(i + 1); if (y) f(i - X); if (y < Y - 1) f(i + X); if (z) f(i - (size_t)X * Y); if (z < Z - 1) f(i + (size_t)X * Y); };
    for (size_t i = 0; i < of.size(); i++) if (of[i] < 0) { const size_t from = go.size(); of[i] = ++n; go.push_back(i); for (size_t g = from; g < go.size(); g++) next(go[g], [&](size_t j) { if (of[j] < 0) { of[j] = n; go.push_back(j); } }); if (go.size() - from > most) { most = go.size() - from; main = n; } }
    if (n < 2) return;
    for (size_t g = 0; g < go.size(); g++) next(go[g], [&](size_t j) { if (!of[j]) { of[j] = of[go[g]]; go.push_back(j); } });
    for (size_t i = 0; i < of.size(); i++) if (of[i] != main) sdf.d[i] = max(sdf.d[i], reach * 1.05f);
  }
  bool loose() const { return q.kind == HEAD || q.kind == WISP; }
  // how thick the cloud is at a place: 0 outside, sigma inside
  F dens(V p, bool fine = true) const {
    F e = sdf.at(p); if (e > reach) return 0;
    F up = q.kind == HEAD ? 1 : q.kind == WISP ? 0.6f : smooth(0.02f, 0.22f, p.y / q.h); V a = V{p.x / sqrtf(wide), p.y, p.z / sqrtf(wide)} * (1 / (lam * 4)) + shift, m = a * 0.9f, b = a + V{S1.at(m), S1.at(m + V{0.31f, 0.70f, 0.12f}), S1.at(m + V{0.63f, 0.20f, 0.81f})} * 0.055f;
    F n = 0.56f * (B1.at(b) - 0.52f) + 0.29f * (B2.at(turn(b, 0.825f, 0.565f, 0.921f, 0.389f) * 1.13f) - 0.52f), k = amp * 1.75f * (0.45f + 0.55f * up); if (e - k * (n + 0.16f) > edge * 4) return 0;
    n += 0.155f * (B2.at(turn(b, -0.323f, 0.946f, 0.622f, 0.783f) * 2.43f) - 0.52f); if (fine) n += 0.085f * (B2.at(turn(b, 0.622f, 0.783f, -0.505f, 0.863f) * 5.3f) - 0.52f) + 0.045f * (B2.at(turn(b, -0.904f, 0.427f, 0.267f, 0.964f) * 11.7f) - 0.52f);
    F rag = S2.at(a * 1.7f), w = q.kind == RAG ? 1 : 0.30f + 0.70f * (1 - up), s = e - k * n + w * amp * 0.45f * rag;
    if (!loose()) s = max(s, amp * (q.kind == RAG ? 0.6f : 0.26f) * (S2.at({a.x * 0.6f, 0.4f, a.z * 0.6f}) + 0.45f) - p.y);          // (a flat foot, a little uneven)
    F over = edge * (1 + 1.1f * (1 - up) + (q.kind == RAG ? 2 : q.kind == WISP ? 1.5f : q.kind == HEAD ? 0.4f : 0) + (q.kind == WISP ? 4.0f : 1.5f) * max(0.0f, rag)); return clampf(-s / over) * sigma;
  }
};

// ---------------------------------------------------------------- light, sent through from five sides
struct Light {
  Grid g; array<vector<F>, 5> T;
  Light(const Body& B, bool low = false) {
    const Grid& s = B.sdf; g.make(s.o, s.pos(s.nx - 1, s.ny - 1, s.nz - 1), max(s.s * 0.8f, B.q.dist * 0.0011f));
#pragma omp parallel for schedule(dynamic)
    for (int k = 0; k < g.nz; k++) for (int j = 0; j < g.ny; j++) for (int i = 0; i < g.nx; i++) g.d[g.id(i, j, k)] = B.dens(g.pos(i, j, k), false) * g.s;
    light(T, g, max(1, (int)(B.lam * 0.16f / g.s)), false, low); if (B.loose()) return;
    // the foot lies in the shade of all that stands over it, whichever way the light comes
#pragma omp parallel for
    for (int k = 0; k < g.nz; k++) for (int j = 0; j < g.ny; j++) { const F y = g.o.y + j * g.s, m = 0.30f + 0.70f * smooth(-0.02f, 0.20f, y / B.q.h); if (m < 0.999f) for (int i = 0; i < g.nx; i++) for (int c = 1; c < 5; c++) T[c][g.id(i, j, k)] *= m; }
  }
  // how much gets through to each place from a side. Light that has been thrown about inside comes further in, and softly
  static void light(array<vector<F>, 5>& T, const Grid& g, int R, bool round, bool low = false) {
    const int side[5][2] = {{1, 1}, {0, 1}, {0, -1}, {2, 1}, {low ? 1 : 2, -1}}, n[3] = {g.nx, g.ny, g.nz};
    for (int q = 0; q < 5; q++) {
      vector<F>& t = T[q]; t.assign(g.d.size(), 0); int ax = side[q][0], a = (ax + 1) % 3, b = (ax + 2) % 3;
#pragma omp parallel for
      for (int u = 0; u < n[a]; u++) for (int v = 0; v < n[b]; v++) { F sum = 0, last = 0; int c[3]; c[a] = u; c[b] = v; for (int w = 0; w < n[ax]; w++) { c[ax] = side[q][1] > 0 ? n[ax] - 1 - w : w; size_t o = g.id(c[0], c[1], c[2]); sum += 0.5f * (last + g.d[o]); last = g.d[o]; t[o] = sum; } }
      scatter(t, g, R, round);
    }
  }
  // t: how much cloud the light has come through; back: how much of it is there. (round: the grid joins itself at its ends in x; 2: in z as well)
  static void scatter(vector<F>& t, const Grid& g, int R, int round) {
    const int n[3] = {g.nx, g.ny, g.nz};
    vector<F> M(t.size()), Q(t.size()); for (size_t i = 0; i < t.size(); i++) M[i] = 0.62f * expf(-0.10f * t[i]) + 0.38f * expf(-0.025f * t[i]);
    for (int x = 0; x < 3; x++) { int A = (x + 1) % 3, C = (x + 2) % 3;
#pragma omp parallel for
      for (int u = 0; u < n[A]; u++) for (int v = 0; v < n[C]; v++) { int c[3]; c[A] = u; c[C] = v; auto o = [&](int w) { c[x] = (round && x == 0) || (round == 2 && x == 2) ? (w % n[x] + n[x]) % n[x] : min(n[x] - 1, max(0, w)); return g.id(c[0], c[1], c[2]); }; F sum = 0; for (int w = -R; w <= R; w++) sum += M[o(w)]; for (int w = 0; w < n[x]; w++) { Q[o(w)] = sum / (2 * R + 1); sum += M[o(w + R + 1)] - M[o(w - R)]; } }
      swap(M, Q); }
    for (size_t i = 0; i < t.size(); i++) t[i] = 0.72f * expf(-t[i]) + 0.12f * expf(-0.32f * t[i]) + 0.40f * M[i];
  }
};

struct Pic { int w, h; vector<array<F, 7>> p; Pic(int W, int H) : w(W), h(H), p((size_t)W * H) { for (auto& x : p) x.fill(0); }
  void save(const char* f) const { FILE* o = fopen(f, "wb"); vector<uint8_t> b(p.size()); for (int c = 0; c < 7; c++) { for (size_t i = 0; i < p.size(); i++) b[i] = (uint8_t)(255 * clampf(p[i][c]) + 0.5f); fwrite(b.data(), 1, b.size(), o); } fclose(o); } };
F TOP = 34 * PI / 180, LOW = -1 * PI / 180;      // the band of the sky a strip of heaps takes in
const F AROUND = 120 * PI / 180, OTOP = 63 * PI / 180, OLOW = 3 * PI / 180;
// one heap into the strip, in front of what is there already
static void draw(Pic& P, const Heap& q) {
  Body B(q); Light L(B); const Grid &s = B.sdf, &g = L.g; const V lo = s.o, hi = s.pos(s.nx - 1, s.ny - 1, s.nz - 1); const F ac = q.az * PI / 180, px = AROUND / P.w, py = (TOP - LOW) / P.h, rx = max(-lo.x, hi.x) / max(1000.0f, q.dist + lo.z) * 1.05f;
  auto row = [&](F el) { return (int)((TOP - el) / py); };
  const int i0 = (int)floorf((ac - rx) / px), i1 = (int)ceilf((ac + rx) / px), j0 = max(0, row(atan2f(q.base + hi.y, q.dist + lo.z)) - 2), j1 = min(P.h - 1, row(atan2f(q.base + lo.y, q.dist + hi.z)) + 2), SS = 2;
  const F step = max(q.dist * px * 0.6f, B.edge * 0.25f);
#pragma omp parallel for schedule(dynamic)
  for (int j = j0; j <= j1; j++) for (int i = i0; i <= i1; i++) {
    F A = 0, C[5] = {0, 0, 0, 0, 0};
    for (int k = 0; k < SS * SS; k++) {
      F az = (i + (k % SS + 0.5f) / SS) * px - ac, el = TOP - (j + (k / SS + 0.5f) / SS) * py; const V d = {sinf(az) * cosf(el), sinf(el), cosf(az) * cosf(el)}, e = {0, -q.base, -q.dist};
      F t0 = 0, t1 = 1e9; const F O[3] = {e.x, e.y, e.z}, D[3] = {d.x, d.y, d.z}, a[3] = {lo.x, lo.y, lo.z}, b[3] = {hi.x, hi.y, hi.z};
      for (int m = 0; m < 3; m++) { if (fabsf(D[m]) < 1e-7f) { if (O[m] < a[m] || O[m] > b[m]) t1 = -1; continue; } F u = (a[m] - O[m]) / D[m], v = (b[m] - O[m]) / D[m]; if (u > v) swap(u, v); t0 = max(t0, u); t1 = min(t1, v); }
      F T = 1, t = t0 + step * ((i * 7 + j * 13 + k * 5) % 11) / 11.0f;
      while (t < t1 && T > 0.004f) {
        V p = e + d * t; F f = s.at(p); if (f > B.reach + step) { t += max(step, (f - B.reach) * 0.9f); continue; }
        F m = B.dens(p); if (m > 0) { F w = T * (1 - expf(-m * step)); auto o = g.find(p); for (int c = 0; c < 5; c++) C[c] += w * g.get(L.T[c], o); T -= w; }
        t += step;
      }
      A += 1 - T;
    }
    A /= SS * SS; if (A < 0.002f) continue; auto& o = P.p[(size_t)j * P.w + ((i % P.w) + P.w) % P.w]; const F keep = 1 - A;
    o[0] = o[0] * keep + A; for (int c = 0; c < 5; c++) o[c + 1] = o[c + 1] * keep + C[c] / (SS * SS); o[6] = o[6] * keep + q.turn * A;
  }
}

// eight of them by themselves, seen from the side out of far away, each in a square of its own: what a camera meets when it goes through a cloud
static void puffs(const char* list, int N, const char* out) {
  ifstream f(list); string l; vector<Heap> H; const char* K[] = {"tower", "fair", "bank", "rag", "head", "wisp"};
  while (getline(f, l)) { if (l.empty() || l[0] == '#') continue; stringstream s(l); string k; Heap q{}; s >> k >> q.w >> q.h >> q.d >> q.seed; q.kind = (int)(find(K, K + 6, k) - K); H.push_back(q); }
  Pic P(4 * N, N * (((int)H.size() + 3) / 4));
  for (int m = 0; m < (int)H.size(); m++) { const Body B(H[m]); const Light L(B, true); const Grid &s = B.sdf, &g = L.g; const V lo = s.o, hi = s.pos(s.nx - 1, s.ny - 1, s.nz - 1);
    // (the square goes round what is really there: a coarse look first)
    F x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (int k = 0; k < g.nz; k++) for (int j = 0; j < g.ny; j++) for (int i = 0; i < g.nx; i++) if (g.d[g.id(i, j, k)] > 0.02f * B.sigma * g.s) { const V p = g.pos(i, j, k); x0 = min(x0, p.x); x1 = max(x1, p.x); y0 = min(y0, p.y); y1 = max(y1, p.y); }
    const F size = max(x1 - x0, y1 - y0) * 1.07f, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, step = max(size / N * 0.6f, B.edge * 0.25f); fprintf(stderr, "%d: %.0f by %.0f\n", m, x1 - x0, y1 - y0);
#pragma omp parallel for schedule(dynamic)
    for (int j = 0; j < N; j++) for (int i = 0; i < N; i++) { F A = 0, C[5] = {0, 0, 0, 0, 0}; const int SS = 2;
      for (int k = 0; k < SS * SS; k++) { const V e = {cx + ((i + (k % SS + 0.5f) / SS) / N - 0.5f) * size, cy + (0.5f - (j + (k / SS + 0.5f) / SS) / N) * size, lo.z}; F T = 1, t = step * ((i * 7 + j * 13 + k * 5) % 11) / 11.0f; if (e.x < lo.x || e.x > hi.x || e.y < lo.y || e.y > hi.y) continue;
        while (t < hi.z - lo.z && T > 0.004f) { const V p = e + V{0, 0, t}; const F f = s.at(p); if (f > B.reach + step) { t += max(step, (f - B.reach) * 0.9f); continue; } const F q = B.dens(p); if (q > 0) { const F w = T * (1 - expf(-q * step)); auto o = g.find(p); for (int c = 0; c < 5; c++) C[c] += w * g.get(L.T[c], o); T -= w; } t += step; }
        A += 1 - T; }
      const F u = min(min(i, N - 1 - i), min(j, N - 1 - j)) / (F)N, k = smooth(0.004f, 0.035f, u) / (SS * SS); auto& o = P.p[(size_t)((m / 4) * N + j) * P.w + (m % 4) * N + i]; o[0] = A * k; for (int c = 0; c < 5; c++) o[c + 1] = C[c] * k; } }
  P.save(out);
}

// ---------------------------------------------------------------- broken cloud over us: a layer some 2600 m up, seen as we see it, from below and slantwise.
// It lies in fields; each field has its place, its lie and its turn (the order in which they come as the sky fills). Everything
// is reckoned round the viewer (angle, distance, height), so light and view both run along straight rows of the grid
struct Field { F az, dist, along, across, turn, size, rank; };
struct Over {
  static constexpr F FOOT = 2600, HIGH = 900, R0 = 900, R1 = 62000; vector<Field> L;
  struct Lie { F x, z, s, c, along, across, rank, az, half; }; vector<Lie> all; typedef vector<const Lie*> Met;
  void lay() { for (auto& f : L) for (int k = -1; k < 2; k++) { const F a = f.az + k * AROUND_, t = f.turn + k * AROUND_, big = max(f.along, f.across) * 1.6f + 2300; all.push_back({f.dist * sinf(a), f.dist * cosf(a), sinf(t), cosf(t), f.along, f.across, f.rank, a, big < f.dist ? asinf(big / f.dist) : PI}); } }
  Met met(F az) const { Met m; for (auto& q : all) if (fabsf(q.az - az) < q.half) m.push_back(&q); return m; }          // (what a direction can meet)
  // how much of a field lies over a spot, 0 none, 1 its middle; and whose turn it is there: each field's own over its middle, going over into the next one's
  F cover(const Met& M, F az, F r, F& rank) const {
    const V p = spot(az, r); F best = 0, sum = 1e-20f, rk = 0, wx = 0, wz = 0; bool warped = false;
    for (auto q : M) { const F X0 = p.x - q->x, Z0 = p.z - q->z, R = max(q->along, q->across) * 1.6f + 2300; if (X0 * X0 + Z0 * Z0 > R * R) continue;
      if (!warped) { warped = true; auto bend = [](V p, F& x, F& z) { x = 1500 * S1.at({p.x / 21000, 0.3f, p.z / 21000}) + 500 * S2.at({p.x / 9000, 0.7f, p.z / 9000}); z = 1500 * S1.at({p.x / 21000, 0.8f, p.z / 21000}) + 500 * S2.at({p.x / 9000, 0.1f, p.z / 9000}); }; bend(p, wx, wz); if (const F k = join(az); k > 0) { F x, z; bend(spot(az - AROUND_, r), x, z); const F sn = sinf(AROUND_), cs = cosf(AROUND_); wx = mixf(wx, x * cs + z * sn, k); wz = mixf(wz, z * cs - x * sn, k); } }
      const F X = X0 + wx, Z = Z0 + wz, u = (X * q->s + Z * q->c) / q->along, v = (X * q->c - Z * q->s) / q->across, e = u * u + v * v, w = expf(-2.5f * e); sum += w; rk += w * q->rank; if (e < 1) best = max(best, 1 - sqrtf(e)); }
    rank = rk / sum; return best;
  }
  static constexpr F AROUND_ = 120 * 3.14159265f / 180;
  struct Spot { F h, tall, rank; };
  static F dome(F b) { return 2 * sqrtf(max(0.0f, b * (2 - b))) - 1; }          // (a billow as it comes has a point in its middle: this makes it round)
  // the heaps of a field: x how high the ground plan stands at a place, y the same without its small ones
  static array<F, 2> cells(V p) { const V a = {p.x / 5200, 0.2f, p.z / 5200}, w = {S1.at(a), 0, S1.at(a + V{0.31f, 0.4f, 0.67f})}, q = {p.x + 420 * w.x, 0, p.z + 420 * w.z}; const F big = 0.46f * dome(B2.at({q.x / 5600, 0.37f, q.z / 7000})) + 0.30f * dome(B1.at({(0.8f * q.x - 0.6f * q.z) / 6100, 0.13f, (0.6f * q.x + 0.8f * q.z) / 6100})); return {big + 0.24f * dome(B2.at({(0.6f * q.x + 0.8f * q.z) / 2500, 0.71f, (0.8f * q.x - 0.6f * q.z) / 2500})), big / 0.76f}; }
  // (over the last degrees of the round the pattern goes over into that before its beginning)
  static F join(F az) { return smooth(AROUND_ * 0.84f, AROUND_, az); }
  static V spot(F az, F r) { return {r * sinf(az), 0, r * cosf(az)}; }
  Spot at(const Met& M, F az, F r) const {
    Spot s{-1, 0, 0}; const F c = cover(M, az, r, s.rank); if (c <= 0) return s; const F k = join(az); auto q = cells(spot(az, r)); if (k > 0) { const auto e = cells(spot(az - AROUND_, r)); for (int i = 0; i < 2; i++) q[i] = mixf(q[i], e[i], k); }
    const F up = 1.30f * smooth(0, 0.85f, c) - 0.70f; s.h = (q[0] - 0.755f) * 2.9f + up; s.tall = smooth(-0.35f, 0.45f, (q[1] - 0.74f) * 2.4f + up); return s;          // (a scrap by itself stays flat)
  }
  static F edge(F r) { return max(20.0f, r * 0.0026f); }          // over how many metres a cloud begins
  static F fine(V p, int oct) { F n = 0.44f * (dome(B2.at({p.x / 1700, p.y / 1700, p.z / 1700})) - 0.6f) + 0.24f * (dome(B2.at({(0.8f * p.x - 0.6f * p.z) / 760, p.y / 700, (0.6f * p.x + 0.8f * p.z) / 760})) - 0.6f); if (oct > 2) n += 0.11f * (dome(B2.at({(0.6f * p.x + 0.8f * p.z) / 330, p.y / 300, (0.8f * p.x - 0.6f * p.z) / 330})) - 0.6f) + 0.10f * S2.at({p.x / 420, p.y / 420, p.z / 420}); if (oct > 3) n += 0.045f * (B2.at({p.x / 150, p.y / 140, p.z / 150}) - 0.5f); return n; }
  // how much of the air is cloud y metres over the foot, 0..1; E: over how many metres it begins
  F full(const Spot& s, F az, F r, F y, F E, int oct) const {
    if (s.h < -0.7f) return 0; const F h = clampf(s.h), top = 250 + 580 * (0.55f * powf(h, 0.8f) + 0.45f * sqrtf(h * (2 - h))) * (0.22f + 0.78f * s.tall), foot = 250 - 130 * sqrtf(h) * (0.4f + 0.6f * s.tall), m = min(top - y, y - foot); if (m < -230) return 0;
    V p = spot(az, r); p.y = y; F n = fine(p, oct), w = S1.at({p.x / 5200, 0.6f, p.z / 5200}); const F k = join(az); if (k > 0) { V q = spot(az - AROUND_, r); q.y = y; n = mixf(n, fine(q, oct), k); w = mixf(w, S1.at({q.x / 5200, 0.6f, q.z / 5200}), k); }
    return clampf((m + (s.h < 0 ? s.h * 260 : 0) + 430 * n * (0.50f + 0.50f * smooth(180, 420, y)) * (0.45f + 0.55f * s.tall)) / (E * (1 + 5 * smooth(-0.05f, 0.35f, w) + 3 * (1 - s.tall))));
  }
};
static void over(const char* list, int W, int H, const char* out) {
  Over O; { ifstream f(list); string l; while (getline(f, l)) { if (l.empty() || l[0] == '#') continue; stringstream s(l); Field q; s >> q.az >> q.dist >> q.along >> q.across >> q.turn >> q.rank; q.az *= PI / 180; q.turn *= PI / 180; O.L.push_back(q); } O.lay(); }
  // the light: a grid of angle, distance (each ring wider than the last by the same part) and height
  const bool quick = getenv("QUICK"); const int NA = quick ? 640 : 1152, NR = quick ? 260 : 460, NY = quick ? 20 : 90; const F da = AROUND / NA, lr = logf(Over::R1 / Over::R0) / NR, dy = Over::HIGH / NY, thick = 0.030f; auto id = [&](int a, int r, int y) { return ((size_t)y * NR + r) * NA + a; }; auto rad = [&](F r) { return Over::R0 * expf((r + 0.5f) * lr); }; vector<F> D((size_t)NA * NR * NY);
#pragma omp parallel for schedule(dynamic)
  for (int a = 0; a < NA; a++) { const F az = (a + 0.5f) * da; const Over::Met M = O.met(az); for (int r = 0; r < NR; r++) { const F R = rad(r); const Over::Spot s = O.at(M, az, R); if (s.h > -0.7f) for (int y = 0; y < NY; y++) D[id(a, r, y)] = thick * O.full(s, az, R, (y + 0.5f) * dy, max(40.0f, Over::edge(R)), 3); } }
  // light from above comes from all the sky, light from a side from a low sun: one metre up for every five along (so a little from below).
  // Each is the mean of several ways: along one way alone every small bulge would draw a line of shade down the wall under it
  struct Way { F a, r, k; }; const vector<Way> ways[4] = {{{0, 0, 0.11f}, {0.6f, 0, 0.11f}, {-0.6f, 0, 0.11f}, {0, 0.6f, 0.11f}, {0, -0.6f, 0.11f}, {1.1f, 1.1f, 0.14f}, {-1.1f, 1.1f, 0.14f}, {1.1f, -1.1f, 0.14f}, {-1.1f, -1.1f, 0.14f}}, {{5, 0, 0.4f}, {4.6f, 2, 0.3f}, {4.6f, -2, 0.3f}}, {{-5, 0, 0.4f}, {-4.6f, 2, 0.3f}, {-4.6f, -2, 0.3f}}, {{0, 5, 0.4f}, {2, 4.6f, 0.3f}, {-2, 4.6f, 0.3f}}};
  // what gets through straight on, and what has been thrown about inside and comes out softly some way further on
  vector<vector<F>> T(4, vector<F>(D.size())); vector<F> t(D.size()), M(D.size()), Q(D.size()); const F far = 130;
  for (int c = 0; c < 4; c++) { fill(M.begin(), M.end(), 0.0f);
    for (const Way& g : ways[c]) { const F path = dy * sqrtf(1 + g.a * g.a + g.r * g.r); const int from = c ? 0 : NY - 1, to = c ? NY : -1, on = c ? 1 : -1;      // (the light from the sides goes up from the foot, that from above comes down from the top)
      for (int y = from; y != to; y += on) {
#pragma omp parallel for
        for (int r = 0; r < NR; r++) { const F R = rad(r), sa = g.a * dy / (R * da), sr = logf(max(0.05f, 1 + g.r * dy / R)) / lr; const int m = max(1, (int)ceilf(max(fabsf(sa), fabsf(sr)) / 1.5f));
          auto get = [&](const vector<F>& f, F a, F q, int Y) { const F x = a + 4 * NA, i = floorf(x), z = clampf(q, 0, NR - 1.01f); const int k = (int)i, l = (int)z; const F u = x - i, v = z - l; return mixf(mixf(f[id(k % NA, l, Y)], f[id((k + 1) % NA, l, Y)], u), mixf(f[id(k % NA, l + 1, Y)], f[id((k + 1) % NA, l + 1, Y)], u), v); };
          for (int a = 0; a < NA; a++) { F s = 0; for (int i = 0; i < m; i++) { const F e = (i + 0.5f) / m; s += get(D, a + e * sa, r + e * sr, clampf(c ? y - (i >= m / 2) : y + (i >= m / 2 && m > 1), 0, NY - 1)) * path / m; } const int Y = y - on; t[id(a, r, y)] = s + (Y >= 0 && Y < NY ? get(t, a + sa, r + sr, Y) : 0); } } }
#pragma omp parallel for
      for (size_t i = 0; i < D.size(); i++) { T[c][i] += g.k * (0.66f * expf(-t[i]) + 0.14f * expf(-0.32f * t[i])); M[i] += g.k * (0.62f * expf(-0.10f * t[i]) + 0.38f * expf(-0.025f * t[i])); } }
#pragma omp parallel for
    for (int y = 0; y < NY; y++) for (int r = 0; r < NR; r++) { const int R = min(NA / 3, (int)(far / (rad(r) * da) + 0.5f)); F sum = 0; for (int w = -R; w <= R; w++) sum += M[id((w + NA) % NA, r, y)]; for (int a = 0; a < NA; a++) { Q[id(a, r, y)] = sum / (2 * R + 1); sum += M[id((a + R + 1) % NA, r, y)] - M[id((a - R + NA) % NA, r, y)]; } }
#pragma omp parallel for
    for (int y = 0; y < NY; y++) for (int r = 0; r < NR; r++) { const int R = (int)(far / (rad(r) * lr) + 0.5f); for (int a = 0; a < NA; a++) { F sum = 0; for (int w = -R; w <= R; w++) sum += Q[id(a, min(NR - 1, max(0, r + w)), y)]; M[id(a, r, y)] = sum / (2 * R + 1); } }
#pragma omp parallel for
    for (int y = 0; y < NY; y++) { const int R = (int)(far / dy + 0.5f); for (int r = 0; r < NR; r++) for (int a = 0; a < NA; a++) { F sum = 0; for (int w = -R; w <= R; w++) sum += M[id(a, r, min(NY - 1, max(0, y + w)))]; const size_t o = id(a, r, y); T[c][o] += 0.42f * sum / (2 * R + 1); } }
  }
  Pic P(W, H); const F px = AROUND / W, py = (OTOP - OLOW) / H; const int SS = quick ? 1 : 2;
#pragma omp parallel for schedule(dynamic)
  for (int i = 0; i < W; i++) { const Over::Met Me = O.met((i + 0.5f) * px); for (int j = 0; j < H; j++) {
    F A = 0, C[4] = {0, 0, 0, 0}, K = 0, Z = 0; { const F el = OTOP - (j + 0.5f) * py; O.cover(Me, (i + 0.5f) * px, min(Over::R1, (Over::FOOT + 250) / tanf(el)), K); }
    for (int k = 0; k < SS * SS; k++) {
      const F az = (i + (k % SS + 0.5f) / SS) * px, el = OTOP - (j + (k / SS + 0.5f) / SS) * py, ct = 1 / tanf(el), sn = 1 / sinf(el), step = clampf(py * Over::FOOT * sn * 1.4f, 9, 60), n = ceilf(Over::HIGH * sn / step), hy = Over::HIGH / n; F t = 1, y = hy * ((i * 7 + j * 13 + k * 5) % 11) / 11.0f; Over::Spot s{-1, 0, 0}; F last = -1e9;
      for (; y < Over::HIGH && t > 0.004f; y += hy) { const F r = (Over::FOOT + y) * ct; if (r > Over::R1) break; if (r - last > 5) { s = O.at(Me, az, r); last = r; } if (s.h <= -0.7f) continue; const F E = Over::edge(r), m = O.full(s, az, r, y, E, r < 9000 ? 4 : 3); if (m <= 0) continue;
        const F w = t * (1 - expf(-m * hy * sn * 1.3f / E)), a = az / da - 0.5f + NA, q = clampf(logf(r / Over::R0) / lr - 0.5f, 0, NR - 1.01f), v = clampf(y / dy - 0.5f, 0, NY - 1.01f); const int a0 = (int)a, q0 = (int)q, v0 = (int)v;
        for (int c = 0; c < 4; c++) { auto g = [&](int da_, int dq, int dv) { return T[c][id((a0 + da_) % NA, q0 + dq, v0 + dv)]; }; C[c] += w * mixf(mixf(mixf(g(0, 0, 0), g(1, 0, 0), a - a0), mixf(g(0, 1, 0), g(1, 1, 0), a - a0), q - q0), mixf(mixf(g(0, 0, 1), g(1, 0, 1), a - a0), mixf(g(0, 1, 1), g(1, 1, 1), a - a0), q - q0), v - v0); }
        Z += w * logf(r / Over::R0); t -= w; }
      A += 1 - t;
    }
    auto& o = P.p[(size_t)j * W + i]; o[0] = A / (SS * SS); for (int c = 0; c < 4; c++) o[c + 1] = C[c] / (SS * SS); o[5] = A > 0 ? Z / A / logf(Over::R1 / Over::R0) : 0; o[6] = K;
  } }
  P.save(out);
}

// ---------------------------------------------------------------- threads of ice, far above all other cloud: small heads of it, each drawn out by the wind into a long tail
// that bends as it sinks. A square that tiles; first plane only
static void ice(int M, const char* out) {
  auto wrapped = [&](const vector<F>& f, F x, F y) { x = x - floorf(x / M) * M; y = y - floorf(y / M) * M; const int i = (int)x % M, j = (int)y % M, I = (i + 1) % M, J = (j + 1) % M; const F u = x - (int)x, v = y - (int)y; return mixf(mixf(f[j * M + i], f[j * M + I], u), mixf(f[J * M + i], f[J * M + I], u), v); };
  vector<F> seed((size_t)M * M), bend(seed.size()), t(seed.size());
#pragma omp parallel for
  for (int j = 0; j < M; j++) for (int i = 0; i < M; i++) { const F u = (i + 0.5f) / M, v = (j + 0.5f) / M, field = smooth(-0.02f, 0.40f, S1.at({u, 0.31f, v}) + 0.45f * S1.at({u * 2, 0.77f, v * 2})), tuft = smooth(0.50f, 0.80f, 0.55f * B1.at({u * 3, 0.2f, v * 4}) + 0.45f * B2.at({u * 3, 0.6f, v * 4})), grain = smooth(0.02f, 0.55f, S2.at({u * 5, 0.4f, v * 13}) + 0.75f * S2.at({u * 11, 0.9f, v * 31}));
    seed[(size_t)j * M + i] = field * (0.22f + 0.78f * tuft) * (0.12f + 0.88f * grain); bend[(size_t)j * M + i] = 0.30f * sinf(2 * PI * v + 0.8f) + 0.55f * S1.at({u, 0.12f, v}) + 0.30f * S1.at({u * 2, 0.52f, v * 2}); }
  const int LONG = M * 0.34f;
#pragma omp parallel for schedule(dynamic)
  for (int j = 0; j < M; j++) for (int i = 0; i < M; i++) { F x = i, y = j, sum = 0; for (int k = 0; k < LONG; k++) { const F a = wrapped(bend, x, y) + 0.45f * k / LONG; sum += wrapped(seed, x, y) * expf(-3.2f * k / LONG) * (k < 6 ? (k + 1) / 7.0f : 1); x -= cosf(a); y -= sinf(a); } t[(size_t)j * M + i] = sum * 3.2f / LONG; }
  Pic P(M, M); for (size_t i = 0; i < t.size(); i++) P.p[i][0] = clampf(1 - expf(-6.5f * t[i])); P.save(out);
}

// ---------------------------------------------------------------- the top of a sea of cloud, seen straight from above: a square that tiles, W metres a side in its own measure, HIGH from
// the lowest valley to the highest head (the level lays it out as large and as high as a place wants it). Planes: how high it stands, light from
// above (all of the sky that a place sees), from the right (+x), from the left, from +z, from -z, how loosely it hangs together there
struct Sea {
  static constexpr F W = 640, HIGH = 72; Grid g; array<vector<F>, 5> T;
  static F dome(F b) { return 2 * sqrtf(max(0.0f, b * (2 - b))) - 1; }
  struct Plan { F h, up; };
  // where it heaps up and where it lies flat (x, z: 0..1. Every noise goes a whole number of rounds from side to side, so that it joins itself)
  static Plan plan(F x, F z) {
    const F u = x + 0.050f * S1.at({x, 0.30f, z}), v = z + 0.050f * S1.at({x, 0.80f, z}), calm = smooth(-0.30f, 0.34f, S1.at({x + 0.52f, 0.55f, z + 0.21f}));
    const F big = clampf(dome(B1.at({u, 0.37f, v}))), mid = clampf(dome(B2.at({u + 0.13f, 0.71f, v + 0.40f})));
    return {13 + 9 * S1.at({x + 0.3f, 0.12f, z}) + (9 + 25 * calm) * big * sqrtf(big) + (3 + 15 * calm) * mid * mid, calm};
  }
  static F full(const Plan& q, F x, F y, F z, int oct) {
    const F e = y - q.h; if (e > 14 || e < -26) return e < 0;
    const F Y = y / W, up = smooth(8, 34, y); F n = 0.52f * (dome(B2.at({x * 2 + 0.31f, Y * 2.1f, z * 2 + 0.77f})) - 0.60f) + 0.24f * (dome(B2.at({z * 4 + 0.11f, Y * 4.4f + 0.2f, x * 4 + 0.63f})) - 0.60f);
    if (oct > 2) n += 0.105f * (dome(B2.at({x * 9 + 0.47f, Y * 9.6f, z * 9 + 0.09f})) - 0.60f); if (oct > 3) n += 0.050f * (B2.at({z * 21 + 0.5f, Y * 21, x * 21 + 0.17f}) - 0.52f);
    const F rag = S2.at({x * 3 + 0.2f, Y * 3, z * 3 + 0.6f}), k = 6 + 18 * (0.25f + 0.75f * q.up) * (0.35f + 0.65f * up);
    return clampf((k * n - e - 5 * (1 - up) * rag) / (1.3f + 9.0f * (1 - up) * (0.5f + max(0.0f, rag)) + 3.0f * (1 - q.up)));
  }
  static constexpr F THICK = 0.34f;          // (how much of the light one metre of it takes)
  // light that comes in slantwise from a side, rise metres up for one along; the square goes on on all sides
  void slant(vector<F>& t, int ax, int sign, F rise) const {
    const int n = g.nx, H = g.ny; t.assign(g.d.size(), 0); const F path = sqrtf(1 + rise * rise);
#pragma omp parallel for
    for (int v = 0; v < n; v++) for (int k = 0; k < 2 * n; k++) { const int w = sign > 0 ? (2 * n - 1 - k) % n : k % n, b = (w + sign + n) % n; auto id = [&](int c, int y) { return ax ? g.id(v, y, c) : g.id(c, y, v); };
      for (int y = 0; y < H; y++) { const F Y = y + rise; const int j = (int)Y; const F f = Y - j; auto get = [&](const vector<F>& q) { return j >= H - 1 ? (j == H - 1 ? q[id(b, j)] * (1 - f) : 0) : mixf(q[id(b, j)], q[id(b, j + 1)], f); }; t[id(w, y)] = get(t) + 0.5f * (get(g.d) + g.d[id(w, y)]) * path; } }
  }
  Sea(int n) {
    g.nx = g.nz = n; g.s = W / n; g.ny = (int)(HIGH / g.s) + 1; g.o = {0, 0, 0}; g.d.assign((size_t)n * n * g.ny, 0);
#pragma omp parallel for schedule(dynamic)
    for (int k = 0; k < n; k++) for (int i = 0; i < n; i++) { const F x = (i + 0.5f) / n, z = (k + 0.5f) / n; const Plan q = plan(x, z); for (int y = 0; y < g.ny; y++) g.d[g.id(i, y, k)] = full(q, x, y * g.s, z, 3) * THICK * g.s; }
    const int R = max(1, (int)(5 / g.s)), S[4][2] = {{0, 1}, {0, -1}, {2, 1}, {2, -1}}; vector<F> t; T[0].assign(g.d.size(), 0);
    for (int q = 0; q < 4; q++) { slant(t, S[q][0], S[q][1], 1); Light::scatter(t, g, R, 2); for (size_t i = 0; i < t.size(); i++) T[0][i] += 0.185f * t[i]; slant(T[q + 1], S[q][0], S[q][1], 0.27f); Light::scatter(T[q + 1], g, R, 2); }
#pragma omp parallel for
    for (int k = 0; k < n; k++) for (int i = 0; i < n; i++) { F sum = 0; for (int y = g.ny - 1; y >= 0; y--) { sum += g.d[g.id(i, y, k)]; t[g.id(i, y, k)] = sum; } }
    Light::scatter(t, g, R, 2); for (size_t i = 0; i < t.size(); i++) T[0][i] += 0.26f * t[i];
  }
  F get(const vector<F>& f, F x, F y, F z) const {
    const int n = g.nx; const F X = x * n - 0.5f + n, Z = z * n - 0.5f + n, Y = clampf(y / g.s, 0, g.ny - 1.001f); const int i = (int)X, k = (int)Z, j = (int)Y; const F u = X - i, w = Z - k, v = Y - j; auto q = [&](int a, int b, int c) { return f[g.id((i + a) % n, j + b, (k + c) % n)]; };
    return mixf(mixf(mixf(q(0, 0, 0), q(1, 0, 0), u), mixf(q(0, 1, 0), q(1, 1, 0), u), v), mixf(mixf(q(0, 0, 1), q(1, 0, 1), u), mixf(q(0, 1, 1), q(1, 1, 1), u), v), w);
  }
};
static void sea(int M, const char* out) {
  const bool quick = getenv("QUICK"); const Sea B(quick ? 256 : 512); Pic P(M, M); const int SS = quick ? 1 : 2; const F step = quick ? 0.8f : 0.4f;
#pragma omp parallel for schedule(dynamic)
  for (int j = 0; j < M; j++) for (int i = 0; i < M; i++) { F C[5] = {0, 0, 0, 0, 0}, Y = 0, Y2 = 0;
    for (int k = 0; k < SS * SS; k++) { const F x = (i + (k % SS + 0.5f) / SS) / M, z = (j + (k / SS + 0.5f) / SS) / M; const Sea::Plan q = Sea::plan(x, z); F t = 1;
      for (F y = min(Sea::HIGH, q.h + 14) - step * ((i * 7 + j * 13 + k * 5) % 11) / 11.0f; y > 0 && t > 0.004f; y -= step) { const F m = Sea::full(q, x, y, z, 4); if (m <= 0) continue; const F w = t * (1 - expf(-m * Sea::THICK * step)); for (int c = 0; c < 5; c++) C[c] += w * B.get(B.T[c], x, y, z); Y += w * y; Y2 += w * y * y; t -= w; } }
    auto& o = P.p[(size_t)j * M + i]; const F n = SS * SS; Y /= n; o[0] = Y / Sea::HIGH; for (int c = 0; c < 5; c++) o[c + 1] = C[c] / n; o[6] = sqrtf(max(0.0f, Y2 / n - Y * Y)) / 6;
  }
  P.save(out);
}

int main(int n, char** v) {
  if (n < 4) { puts("clouds heaps LIST W H LOW HIGH OUT | clouds over LIST W H OUT | clouds ice N OUT | clouds sea N OUT | clouds puffs LIST N OUT"); return 1; }
  noises(); const string what = v[1];
  if (what == "ice") { ice(atoi(v[2]), v[3]); return 0; }
  if (what == "sea") { sea(atoi(v[2]), v[3]); return 0; }
  if (what == "puffs") { puffs(v[2], atoi(v[3]), v[4]); return 0; }
  if (what == "over") { over(v[2], atoi(v[3]), atoi(v[4]), v[5]); return 0; }
  if (what == "heaps") {
    ifstream f(v[2]); string l; vector<Heap> H; const char* K[] = {"tower", "fair", "bank", "rag"};
    while (getline(f, l)) { if (l.empty() || l[0] == '#') continue; stringstream s(l); string k; Heap q; s >> k >> q.az >> q.dist >> q.base >> q.w >> q.h >> q.d >> q.seed >> q.turn; q.kind = (int)(find(K, K + 4, k) - K); H.push_back(q); }
    stable_sort(H.begin(), H.end(), [](const Heap& a, const Heap& b) { return a.dist > b.dist; }); LOW = atof(v[5]) * PI / 180; TOP = atof(v[6]) * PI / 180; Pic P(atoi(v[3]), atoi(v[4])); int i = 0;
    for (auto& q : H) { draw(P, q); fprintf(stderr, "\r%d of %d ", ++i, (int)H.size()); } fputs("\n", stderr); P.save(v[7]);
  }
  return 0;
}
