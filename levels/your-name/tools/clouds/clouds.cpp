// The clouds of the sky, made once and kept as pictures. They are shapes in space, not paint: heaps grown out of lobes on
// lobes over a flat foot, each at its own distance, with light sent through them from several sides. What is kept is how much
// of the light from each side reaches the eye, so one picture does for any sun: skies.js mixes the sides for the hour.
//
//   g++ -O3 -march=native -ffast-math -fopenmp clouds.cpp -o clouds
//   clouds heaps LIST W H OUT     a strip that runs 120 degrees round the sky and joins itself at its ends, -1..34 degrees high
//   clouds deck  N OUT            a sheet of high broken cloud seen from below, that tiles
// LIST: one heap a line: kind (tower fair bank rag)  azimuth  distance  foot  width  height  depth  seed      degrees and metres
// OUT: raw bytes, seven planes one after the other, top row first: how much cloud, light from above, from the right, from the
// left, from behind it, from the viewer's side, how far away it is. For the deck: how thick, light from above, from +x, -x, +z,
// -z (each a little from below, as a low sun gives it), and in the last plane high streaks of ice that belong to no other cloud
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
enum { TOWER, FAIR, BANK, RAG };
struct Heap { int kind; F az, dist, base, w, h, d; uint32_t seed; };
struct Ball { V c; F r; };
// lobes on lobes: a few turrets over a wide foot, the tallest near the middle, each narrower towards its head; bulges on each of
// them, smaller ones on those. (A bank is grown short and round and pulled out sideways afterwards: Body, wide)
static vector<Ball> grow(const Heap& q, F wide) {
  Rng r(q.seed); vector<Ball> A, C, D; const F w = q.w / wide, d = q.d / wide;
  auto bulge = [&](const vector<Ball>& from, int n, F lo, F hi, F up, vector<Ball>& out) {
    for (auto& a : from) for (int i = 0; i < n; i++) { F t = r() * 2 * PI, y = mixf(-0.30f, 1, powf(r(), up)), s = sqrtf(max(0.0f, 1 - y * y)), R = a.r * r.in(lo, hi); out.push_back({a.c + V{cosf(t) * s, y, sinf(t) * s} * (a.r * 0.84f), R}); }
  };
  if (q.kind == RAG) {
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
    lam = q.kind == TOWER ? q.w * 0.155f : q.kind == FAIR ? q.w * 0.24f : q.h * 0.72f;                       // how wide the largest bulges are, how far they stand out,
    amp = lam * (q.kind == RAG ? 0.42f : q.kind == BANK ? 0.30f : 0.25f);
    edge = max(q.dist * 0.0014f, lam * (q.kind == RAG ? 0.16f : q.kind == BANK ? 0.070f : 0.035f));          // and over how many metres the cloud begins
    sigma = 1.5f / edge; reach = amp * 1.3f; V lo = {1e9, 1e9, 1e9}, hi = {-1e9, -1e9, -1e9};
    for (auto& b : L) { lo = {min(lo.x, (b.c.x - b.r) * wide), 0, min(lo.z, (b.c.z - b.r) * wide)}; hi = {max(hi.x, (b.c.x + b.r) * wide), max(hi.y, b.c.y + b.r), max(hi.z, (b.c.z + b.r) * wide)}; }
    F pad = reach + edge * 2, k = big * 0.05f; lo = {lo.x - pad, -pad * 0.6f, lo.z - pad}; hi = hi + V{pad, pad, pad}; sdf.make(lo, hi, max(hi.x - lo.x, max(hi.y - lo.y, hi.z - lo.z)) / 190);
#pragma omp parallel for schedule(dynamic)
    for (int z = 0; z < sdf.nz; z++) for (int y = 0; y < sdf.ny; y++) for (int x = 0; x < sdf.nx; x++) {
      V p = sdf.pos(x, y, z); p.x /= wide; p.z /= wide; F e = 1e9; for (auto& b : L) { F t = len(p - b.c) - b.r; if (t < e + k) { F h = max(k - fabsf(t - e), 0.0f) / k; e = min(t, e) - h * h * k * 0.25f; } } sdf.d[sdf.id(x, y, z)] = e;
    }
  }
  // how thick the cloud is at a place: 0 outside, sigma inside
  F dens(V p, bool fine = true) const {
    F e = sdf.at(p); if (e > reach) return 0;
    F up = smooth(0.02f, 0.22f, p.y / q.h); V a = V{p.x / sqrtf(wide), p.y, p.z / sqrtf(wide)} * (1 / (lam * 4)) + shift, m = a * 0.9f, b = a + V{S1.at(m), S1.at(m + V{0.31f, 0.70f, 0.12f}), S1.at(m + V{0.63f, 0.20f, 0.81f})} * 0.055f;
    F n = 0.56f * (B1.at(b) - 0.52f) + 0.29f * (B2.at(turn(b, 0.825f, 0.565f, 0.921f, 0.389f) * 1.13f) - 0.52f), k = amp * 1.75f * (0.45f + 0.55f * up); if (e - k * (n + 0.16f) > edge * 4) return 0;
    n += 0.155f * (B2.at(turn(b, -0.323f, 0.946f, 0.622f, 0.783f) * 2.43f) - 0.52f); if (fine) n += 0.085f * (B2.at(turn(b, 0.622f, 0.783f, -0.505f, 0.863f) * 5.3f) - 0.52f) + 0.045f * (B2.at(turn(b, -0.904f, 0.427f, 0.267f, 0.964f) * 11.7f) - 0.52f);
    F rag = S2.at(a * 1.7f), w = q.kind == RAG ? 1 : 0.30f + 0.70f * (1 - up), s = e - k * n + w * amp * 0.45f * rag;
    s = max(s, amp * (q.kind == RAG ? 0.6f : 0.26f) * (S2.at({a.x * 0.6f, 0.4f, a.z * 0.6f}) + 0.45f) - p.y);          // (a flat foot, a little uneven)
    F over = edge * (1 + 1.1f * (1 - up) + (q.kind == RAG ? 2 : 0) + 1.5f * max(0.0f, rag)); return clampf(-s / over) * sigma;
  }
};

// ---------------------------------------------------------------- light, sent through from five sides
struct Light {
  Grid g; array<vector<F>, 5> T;
  Light(const Body& B) {
    const Grid& s = B.sdf; g.make(s.o, s.pos(s.nx - 1, s.ny - 1, s.nz - 1), max(s.s * 0.8f, B.q.dist * 0.0011f));
#pragma omp parallel for schedule(dynamic)
    for (int k = 0; k < g.nz; k++) for (int j = 0; j < g.ny; j++) for (int i = 0; i < g.nx; i++) g.d[g.id(i, j, k)] = B.dens(g.pos(i, j, k), false) * g.s;
    light(T, g, max(1, (int)(B.lam * 0.16f / g.s)), false);
    // the foot lies in the shade of all that stands over it, whichever way the light comes
#pragma omp parallel for
    for (int k = 0; k < g.nz; k++) for (int j = 0; j < g.ny; j++) { const F y = g.o.y + j * g.s, m = 0.30f + 0.70f * smooth(-0.02f, 0.20f, y / B.q.h); if (m < 0.999f) for (int i = 0; i < g.nx; i++) for (int c = 1; c < 5; c++) T[c][g.id(i, j, k)] *= m; }
  }
  // how much gets through to each place from a side. Light that has been thrown about inside comes further in, and softly
  static void light(array<vector<F>, 5>& T, const Grid& g, int R, bool round) {
    const int side[5][2] = {{1, 1}, {0, 1}, {0, -1}, {2, 1}, {2, -1}}, n[3] = {g.nx, g.ny, g.nz};
    for (int q = 0; q < 5; q++) {
      vector<F>& t = T[q]; t.assign(g.d.size(), 0); int ax = side[q][0], a = (ax + 1) % 3, b = (ax + 2) % 3;
#pragma omp parallel for
      for (int u = 0; u < n[a]; u++) for (int v = 0; v < n[b]; v++) { F sum = 0, last = 0; int c[3]; c[a] = u; c[b] = v; for (int w = 0; w < n[ax]; w++) { c[ax] = side[q][1] > 0 ? n[ax] - 1 - w : w; size_t o = g.id(c[0], c[1], c[2]); sum += 0.5f * (last + g.d[o]); last = g.d[o]; t[o] = sum; } }
      vector<F> M(t.size()), Q(t.size()); for (size_t i = 0; i < t.size(); i++) M[i] = 0.62f * expf(-0.10f * t[i]) + 0.38f * expf(-0.025f * t[i]);
      for (int x = 0; x < 3; x++) { int A = (x + 1) % 3, C = (x + 2) % 3;
#pragma omp parallel for
        for (int u = 0; u < n[A]; u++) for (int v = 0; v < n[C]; v++) { int c[3]; c[A] = u; c[C] = v; auto o = [&](int w) { c[x] = round && x != 1 ? (w % n[x] + n[x]) % n[x] : min(n[x] - 1, max(0, w)); return g.id(c[0], c[1], c[2]); }; F sum = 0; for (int w = -R; w <= R; w++) sum += M[o(w)]; for (int w = 0; w < n[x]; w++) { Q[o(w)] = sum / (2 * R + 1); sum += M[o(w + R + 1)] - M[o(w - R)]; } }
        swap(M, Q); }
      for (size_t i = 0; i < t.size(); i++) t[i] = 0.72f * expf(-t[i]) + 0.12f * expf(-0.32f * t[i]) + 0.40f * M[i];
    }
  }
};

struct Pic { int w, h; vector<array<F, 7>> p; Pic(int W, int H) : w(W), h(H), p((size_t)W * H) { for (auto& x : p) x.fill(0); }
  void save(const char* f) const { FILE* o = fopen(f, "wb"); vector<uint8_t> b(p.size()); for (int c = 0; c < 7; c++) { for (size_t i = 0; i < p.size(); i++) b[i] = (uint8_t)(255 * clampf(p[i][c]) + 0.5f); fwrite(b.data(), 1, b.size(), o); } fclose(o); } };
const F AROUND = 120 * PI / 180, TOP = 34 * PI / 180, LOW = -1 * PI / 180;
// one heap into the strip, in front of what is there already
static void draw(Pic& P, const Heap& q) {
  Body B(q); Light L(B); const Grid &s = B.sdf, &g = L.g; const V lo = s.o, hi = s.pos(s.nx - 1, s.ny - 1, s.nz - 1); const F ac = q.az * PI / 180, px = AROUND / P.w, py = (TOP - LOW) / P.h, haze = 1 - expf(-q.dist / 30000), rx = max(-lo.x, hi.x) / max(1000.0f, q.dist + lo.z) * 1.05f;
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
    o[0] = o[0] * keep + A; for (int c = 0; c < 5; c++) o[c + 1] = o[c + 1] * keep + C[c] / (SS * SS); o[6] = o[6] * keep + haze * A;
  }
}

// ---------------------------------------------------------------- a sheet of broken cloud over us, seen from straight below. Everything in it repeats after one
// sheet, so the noise is only ever asked at whole multiples of its side
static void deck(int M, const char* out) {
  const F side = 9000, thick = 900; const int Y = 60; const F sx = side / M, sy = thick / Y; vector<F> D((size_t)M * M * Y); auto id = [&](int i, int j, int k) { return ((size_t)j * M + k) * M + i; };
#pragma omp parallel for schedule(dynamic)
  for (int k = 0; k < M; k++) for (int i = 0; i < M; i++) {
    const F u = (i + 0.5f) / M, v = (k + 0.5f) / M; const V o = {u, 0.17f, v}; const F wx = S1.at(o) * 0.050f + S2.at(o * 2) * 0.012f, wz = S1.at(o + V{0.37f, 0.5f, 0.71f}) * 0.050f + S2.at(o * 2 + V{0.2f, 0.3f, 0.6f}) * 0.012f, a = u + wx, b = v + wz;
    // (it lies in fields: close together inside one, cell by cell, a few loose ones round its edge, and nothing between two fields)
    const F field = smooth(-0.20f, 0.26f, S1.at({u, 0.63f, v}) * 0.95f + S1.at({v, 0.21f, u}) * 0.30f), e = 0.24f * B1.at({a * 3, 0.31f, b * 4}) + 0.44f * B2.at({b * 3, 0.77f, a * 2}) + 0.32f * B2.at({a * 6, 0.43f, b * 5}), q = clampf((e - 0.70f + 0.50f * field) * 2.7f, -1, 1);
    for (int j = 0; j < Y; j++) {
      const F y = (j + 0.5f) / Y, p = y * thick / side, n = 0.42f * (B2.at({a * 6, p * 6 + 0.1f, b * 6}) - 0.5f) + 0.33f * (B2.at({b * 14, p * 14, a * 14}) - 0.5f) + 0.25f * (B2.at({a * 31, p * 31, b * 31}) - 0.5f), top = 0.30f + 0.62f * q, foot = 0.30f - 0.20f * sqrtf(max(q, 0.0f));
      const F s = min(top - y, y - foot) * thick + 260 * n * (0.60f + 0.40f * smooth(0.12f, 0.5f, y)); D[id(i, j, k)] = q > -0.6f ? clampf(s / 130) * 0.010f : 0;
    }
  }
  // light from the four sides climbs one layer for every four or so it goes along
  vector<vector<F>> T(5, vector<F>(D.size())); const int run = max(1, (int)lround(sy / sx * 3.6f)); const F path = sqrtf(sy * sy + run * sx * run * sx) / run;
#pragma omp parallel for
  for (int k = 0; k < M; k++) for (int i = 0; i < M; i++) { F t = 0; for (int j = Y - 1; j >= 0; j--) { t += D[id(i, j, k)] * sy; T[0][id(i, j, k)] = t; } }
  const int go[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
  for (int c = 0; c < 4; c++) for (int j = 0; j < Y; j++) {
#pragma omp parallel for
    for (int k = 0; k < M; k++) for (int i = 0; i < M; i++) { F t = 0; for (int m = 0; m < run; m++) t += D[id((i + go[c][0] * (m + 1) + 4 * M) % M, max(0, j - (m >= run / 2)), (k + go[c][1] * (m + 1) + 4 * M) % M)] * path; T[c + 1][id(i, j, k)] = t * 0.8f + (j ? T[c + 1][id((i + go[c][0] * run + 4 * M) % M, j - 1, (k + go[c][1] * run + 4 * M) % M)] : 0); }
  }
  Pic P(M, M);
#pragma omp parallel for
  for (int k = 0; k < M; k++) for (int i = 0; i < M; i++) {
    F t = 1, all = 0, C[5] = {0, 0, 0, 0, 0}; for (int j = 0; j < Y; j++) { const F m = D[id(i, j, k)] * sy, w = t * (1 - expf(-m)); all += m; for (int c = 0; c < 5; c++) { const F q = T[c][id(i, j, k)]; C[c] += w * (c ? 0.80f * expf(-q * 0.9f) + 0.20f * expf(-q * 0.18f) : 0.45f * expf(-q * 0.55f) + 0.55f * expf(-q * 0.13f)); } t -= w; if (t < 0.003f) t = 0; }
    auto& o = P.p[(size_t)k * M + i]; o[0] = 1 - expf(-all / 1.7f); const F full = max(1 - t, 0.02f); for (int c = 0; c < 5; c++) o[c + 1] = C[c] / full;
    // ice, blown out into long threads that bend
    const F u = (i + 0.5f) / M, v = (k + 0.5f) / M, w = 2 * PI, a = u + 0.020f * sinf(w * v + 0.7f), b = v + 0.045f * sinf(w * u + 1.1f) + 0.016f * sinf(w * (2 * u + v) + 2.3f) + 0.006f * S1.at({u * 2, 0.4f, v});
    const F where = smooth(-0.06f, 0.42f, S1.at({u, 0.35f, b * 2}) + 0.30f * S2.at({a, 0.6f, b * 3})), thread = 0.42f * S2.at({a, 0.13f, b * 5}) + 0.33f * S2.at({a, 0.55f, b * 13}) + 0.25f * S2.at({a * 2, 0.8f, b * 31}); o[6] = clampf(where * (0.42f + 1.5f * thread));
  }
  P.save(out);
}

int main(int n, char** v) {
  if (n < 4) { puts("clouds heaps LIST W H OUT | clouds deck N OUT"); return 1; }
  noises(); const string what = v[1];
  if (what == "deck") { deck(atoi(v[2]), v[3]); return 0; }
  if (what == "heaps") {
    ifstream f(v[2]); string l; vector<Heap> H; const char* K[] = {"tower", "fair", "bank", "rag"};
    while (getline(f, l)) { if (l.empty() || l[0] == '#') continue; stringstream s(l); string k; Heap q; s >> k >> q.az >> q.dist >> q.base >> q.w >> q.h >> q.d >> q.seed; q.kind = (int)(find(K, K + 4, k) - K); H.push_back(q); }
    stable_sort(H.begin(), H.end(), [](const Heap& a, const Heap& b) { return a.dist > b.dist; }); Pic P(atoi(v[3]), atoi(v[4])); int i = 0;
    for (auto& q : H) { draw(P, q); fprintf(stderr, "\r%d of %d ", ++i, (int)H.size()); } fputs("\n", stderr); P.save(v[5]);
  }
  return 0;
}
