"""Drop 1 "build" (bars 9-16), high quality: the first world she makes.

The road is a causeway of light stone blocks floating high above a sand plain; the blocks
ahead are still flying in to their places. A plus-shaped stone tower rises on the left,
a block city sits on the plain below with a light pillar falling on it.

blender -b -P hq_build.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
PLAIN_Y = -8.0
BLOCK_DEPTH = 1.3        # road stones are chunky; the top stays at y 0
FLY_FROM = 13.0          # path metres ahead of the head where blocks are still flying in
SKY = "#b9dcf7"

LOOK = {
    "bloom": 0.6, "bloom_threshold": 0.82, "bloom_tint": (1.0, 0.96, 0.92),
    "haze": "#c4e4fb", "haze_from": 0.5, "haze_max": 0.42,
    "shadow_tint": (0.84, 0.9, 1.0), "vignette": 0.06, "saturation": 1.5,
    "shafts": ((0.28, 0.04, 0.08), (0.45, 0.07, 0.06), (0.66, 0.03, 0.07)),
}


def mats():
    return {
        "stone_road": sc.stone_mat("pal_stone_light", "#eef2f6", "#dfe6ee", rough=0.6, scale=0.6, bump=0.12),
        "stone_l": sc.stone_mat("pal_stone_light2", "#cfdcef", "#bccde6", rough=0.7, scale=0.5),
        "stone_m": sc.stone_mat("pal_stone_mid", "#8eaedb", "#7b9bcb", rough=0.75, scale=0.5),
        "stone_d": sc.stone_mat("pal_stone_dark", "#6684b8", "#5874a8", rough=0.8, scale=0.5),
        "rock": sc.stone_mat("pal_rock_under", "#b8a48e", "#8f7c6c", rough=0.85, scale=0.3, bump=0.4),
        "sand": sc.stone_mat("pal_sand", "#f4d39c", "#e6bd83", rough=0.95, scale=0.04, bump=0.1),
        "roof": hq.pbr("pal_roof_teal", "#5ec2c4", rough=0.5),
        "glow": hq.pbr("pal_window", "#fff2cf", emit="#ffd98a", emit_strength=3.0),
        "cloud": hq.pbr("pal_cloud", "#ffffff", rough=1.0, sheen=0.6),
    }


def rel(head, da, dl):
    """Game (x, z) at (along, lateral) offsets from the line head."""
    return at(head[0] + da, head[1] + dl)


def to_along_lat(x, z):
    h = math.sqrt(0.5)
    return (h * (x + z), h * (z - x))


def road_cells(pts):
    """Road rectangles with no overlap: each segment owns the corner square where it starts."""
    rects = []
    n = len(pts) - 1
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        last = i == n - 1
        if a[1] == b[1]:  # along +X
            x0, x1 = a[0] - 1.0, b[0] + (1.0 if last else -1.0)
            rects.append(("x", x0, x1, a[1] - 1.0, a[1] + 1.0, i))
        else:             # along +Z
            z0, z1 = a[1] - 1.0, b[1] + (1.0 if last else -1.0)
            rects.append(("z", a[0] - 1.0, a[0] + 1.0, z0, z1, i))
    return rects


def stone_block(name, x0, x1, z0, z1, y0, y1, mat, bev=0.07):
    bm = bmesh.new()
    res = bmesh.ops.create_cube(bm, size=1.0)
    cx, cz, cy = (x0 + x1) / 2, (z0 + z1) / 2, (y0 + y1) / 2
    for v in res["verts"]:
        v.co = g2b((x1 - x0) / 2 * (1 if v.co.x > 0 else -1), (y1 - y0) / 2 * (1 if v.co.z > 0 else -1),
                   (z1 - z0) / 2 * (1 if v.co.y < 0 else -1))
    o = hq.mesh_obj(name, bm, [mat])
    o.location = g2b(cx, cy, cz)
    hq.bevel(o, bev, 3, angle=False)
    hq.smooth_shade(o)
    return o


def build_road(M, pts, rng, head_s):
    """Road made of separate stone blocks, each hanging a rough rock under it."""
    blocks = []
    walked_at = {}
    s0 = 0.0
    for a, b in zip(pts, pts[1:]):
        walked_at[(a, b)] = s0
        s0 += abs(b[0] - a[0]) + abs(b[1] - a[1])
    for axis, x0, x1, z0, z1, i in road_cells(pts):
        a, b = pts[i], pts[i + 1]
        lo, hi = (x0, x1) if axis == "x" else (z0, z1)
        t = lo
        while t < hi - 0.05:
            L = min(hi - t, rng.choice((1.4, 1.8, 2.0, 2.4)))
            if hi - (t + L) < 0.7:
                L = hi - t
            g = 0.05
            if axis == "x":
                bx0, bx1, bz0, bz1 = t + g, t + L - g, z0 + g, z1 - g
            else:
                bx0, bx1, bz0, bz1 = x0 + g, x1 - g, t + g, t + L - g
            cx, cz = (bx0 + bx1) / 2, (bz0 + bz1) / 2
            s = walked_at[(a, b)] + abs((cx if axis == "x" else cz) - (a[0] if axis == "x" else a[1]))
            blk = stone_block("road_block", bx0, bx1, bz0, bz1, -BLOCK_DEPTH, 0.0, M["stone_road"], 0.06)
            blocks.append((blk, s))
            if rng.random() < 0.4 and s < head_s + FLY_FROM:
                build_column(M, cx, cz, min(bx1 - bx0, bz1 - bz0) / 2, rng)
            t += L
    # Blocks ahead of the head are still on their way in.
    for blk, s in blocks:
        k = min(1.0, max(0.0, (s - head_s - FLY_FROM) / 26.0))
        if k <= 0:
            continue
        k = k ** 1.3
        side = 1 if rng.random() < 0.5 else -1
        al, la = to_along_lat(blk.location.x, -blk.location.y)
        nx, nz = at(al + rng.uniform(-2, 4) * k, la + side * rng.uniform(4, 9) * k)
        blk.location = g2b(nx, rng.uniform(-4, 9) * k - BLOCK_DEPTH / 2, nz)
        blk.rotation_euler = (rng.uniform(-1, 1) * 0.9 * k, rng.uniform(-1, 1) * 0.9 * k, rng.uniform(-1, 1) * 1.2 * k)
    return blocks


def build_column(M, cx, cz, half, rng):
    """A stack of shrinking grey-blue stones holding a road block up from the sand."""
    y = -BLOCK_DEPTH - 0.04
    h = half * 0.85
    while y > PLAIN_Y - 0.5:
        lh = rng.uniform(1.2, 2.0)
        ox, oz = rng.uniform(-0.15, 0.15), rng.uniform(-0.15, 0.15)
        o = stone_block("column", cx + ox - h, cx + ox + h, cz + oz - h, cz + oz + h, y - lh, y,
                        rng.choice((M["stone_m"], M["stone_m"], M["stone_d"])), 0.08)
        o.rotation_euler = (0, 0, rng.uniform(-0.12, 0.12))
        y -= lh + 0.04
        h *= rng.uniform(0.85, 1.05)


def build_line(M, pts):
    rects, walked = [], 0.0
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if walked >= HEAD_AT:
            break
        e = b if walked + L <= HEAD_AT else sc.point_at(pts, HEAD_AT)
        x0, x1 = sorted((a[0], e[0]))
        z0, z1 = sorted((a[1], e[1]))
        rects.append((x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5))
        walked += L
    sc.union_slab("line", rects, 0.0, 1.0, M["line"], 0.07)


def build_tower(M, base, rng, top_y=16.0, lh=2.2):
    """Plus-shaped stone tower: a core of stacked blocks with four arms whose length steps in and out,
    narrowing upward; the top levels are still floating into place."""
    gx, gz = base
    levels = int((top_y - PLAIN_Y) / lh)
    objs = []
    for i in range(levels):
        y0 = PLAIN_Y + i * lh
        f = 1.0 - i / (levels + 4)
        half = 1.1 + 0.9 * f
        lift = max(0, i - (levels - 4)) * 1.4
        core_mat = M["stone_m"] if i % 4 else M["stone_d"]
        objs.append(stone_block("tower", gx - half, gx + half, gz - half, gz + half,
                                y0 + 0.03 + lift * 0.3, y0 + lh - 0.03 + lift * 0.3, core_mat, 0.1))
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            arm = (0.9 + 2.0 * f) * rng.uniform(0.75, 1.15)
            w = half * 0.8
            c = half + arm / 2 + 0.06
            jit = lift * rng.uniform(0.4, 1.2)
            ox, oz = gx + dx * (c + jit * 0.6), gz + dz * (c + jit * 0.6)
            hx, hz = (arm / 2, w) if dx else (w, arm / 2)
            o = stone_block("tower_arm", ox - hx, ox + hx, oz - hz, oz + hz, y0 + 0.06 + jit, y0 + lh - 0.06 + jit,
                            M["stone_l"] if (i + dx + dz) % 3 else M["stone_m"], 0.1)
            if lift:
                o.rotation_euler = (rng.uniform(-0.2, 0.2), rng.uniform(-0.2, 0.2), rng.uniform(-0.3, 0.3))
            objs.append(o)
    # Stones circling the top on their way up.
    top = PLAIN_Y + levels * lh
    for j in range(12):
        a = j / 12 * math.tau + rng.uniform(-0.2, 0.2)
        r = rng.uniform(6, 10)
        s = rng.uniform(0.5, 1.2)
        y = top + rng.uniform(-8, 4)
        o = stone_block("tower_float", gx + math.cos(a) * r - s, gx + math.cos(a) * r + s,
                        gz + math.sin(a) * r - s * 0.7, gz + math.sin(a) * r + s * 0.7, y - s * 0.6, y + s * 0.6,
                        rng.choice((M["stone_l"], M["stone_road"])), 0.08)
        o.rotation_euler = (rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0, 1))
        objs.append(o)
    return objs


def build_city(M, center, rng, n=150):
    """Miniature block city on the plain far below: stacked cubes, teal roofs, a few lit windows."""
    cx, cz = center
    out = []
    for i in range(n):
        r = 17 * math.sqrt(rng.random())
        a = rng.uniform(0, math.tau)
        bx, bz = cx + math.cos(a) * r * 1.3, cz + math.sin(a) * r
        w = rng.uniform(0.5, 1.2)
        d = rng.uniform(0.5, 1.2)
        hgt = rng.uniform(1.2, 3.5) * (1.9 - r / 17)
        mat = rng.choice((M["stone_l"], M["stone_road"], M["stone_m"]))
        out.append(stone_block("city", bx - w, bx + w, bz - d, bz + d, PLAIN_Y - 0.5, PLAIN_Y + hgt, mat, 0.06))
        if rng.random() < 0.5:
            w2, d2 = w * rng.uniform(0.4, 0.75), d * rng.uniform(0.4, 0.75)
            out.append(stone_block("city_top", bx - w2, bx + w2, bz - d2, bz + d2, PLAIN_Y + hgt,
                                   PLAIN_Y + hgt + rng.uniform(0.4, 1.2), M["roof"], 0.06))
        if rng.random() < 0.35:
            out.append(stone_block("city_win", bx + w - 0.02, bx + w + 0.05, bz - 0.2, bz + 0.2,
                                   PLAIN_Y + hgt * 0.45, PLAIN_Y + hgt * 0.45 + 0.4, M["glow"], 0.0))
    for j in range(14):
        bx, bz = cx + rng.uniform(-14, 14), cz + rng.uniform(-14, 14)
        s = rng.uniform(0.4, 0.9)
        y = PLAIN_Y + rng.uniform(5, 14)
        o = stone_block("city_fall", bx - s, bx + s, bz - s, bz + s, y - s, y + s, M["stone_l"], 0.1)
        o.rotation_euler = (rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0, 1))
        out.append(o)
    return out


def build_debris(M, head, pts, rng, n=46):
    """Loose stone chips in the air: beside the road (never above it within 5 m) and below it."""
    for _ in range(n):
        da = rng.uniform(-28, 40)
        dl = rng.uniform(-14, 14)
        gx, gz = rel(head, da, dl)
        dist = sc.dist_to_path(pts, gx, gz)
        y = rng.uniform(-6, 9)
        if dist < 5 and y > -5:
            y = rng.uniform(-6, -3)
        s = rng.uniform(0.25, 0.8) * 1.0
        o = stone_block("chip", gx - s, gx + s, gz - s * rng.uniform(0.5, 1), gz + s * rng.uniform(0.5, 1),
                        y - s * 0.6, y + s * 0.6, rng.choice((M["stone_l"], M["stone_m"], M["stone_road"])), 0.05 * s)
        o.rotation_euler = (rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3))


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(9)
    M = mats()
    M["road"], M["line"] = sc.road_mats()
    pts = sc.path_points()
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    build_road(M, pts, rng, HEAD_AT)
    build_line(M, pts)
    target = g2b(hx, 0.5, hz)

    tx, tz = rel(head, 4.0, -11.5)
    build_tower(M, (tx, tz), rng)
    cx, cz = rel(head, 26.0, 17.0)
    build_city(M, (cx, cz), rng)
    px, pz = rel(head, 24.0, 8.5)
    sc.light_pillar(px, pz, PLAIN_Y, height=300, radius=1.1, color="#fff6e4", strength=7.0)
    build_debris(M, head, pts, rng)
    for _ in range(26):
        gx, gz = rel(head, rng.uniform(-25, 35), rng.uniform(-16, 16))
        if sc.dist_to_path(pts, gx, gz) < 2.5:
            continue
        r = rng.uniform(0.4, 1.3)
        o = stone_block("ruin", gx - r, gx + r, gz - r * 0.8, gz + r * 0.8, PLAIN_Y - 1.0, PLAIN_Y + r * rng.uniform(0.3, 1.0),
                        rng.choice((M["stone_l"], M["stone_m"])), 0.08)
        o.rotation_euler = (rng.uniform(-0.25, 0.25), rng.uniform(-0.25, 0.25), rng.uniform(0, 3))

    plain = sc.ground("plain", M["sand"], rel(head, 40, 0), 300, PLAIN_Y - 0.6, amp=0.7, freq=0.09, res=200, seed=3)
    plain.visible_shadow = False
    sc.motes(rng, 70, along=(head[0] - 25, head[0] + 40), lat=(head[1] - 20, head[1] + 20), height=(1.5, 20),
             color="#fff4e0", strength=7.0)

    sc.sky_and_sun(sky=SKY, sky_strength=1.15, sun="#fff1dc", sun_energy=4.2, toward=(0.6, 0.8), elevation=38)
    sc.height_fog(SKY, -2.0, PLAIN_Y - 6, max_f=0.25)
    sc.save_and_render("build", target, LOOK)


main()
