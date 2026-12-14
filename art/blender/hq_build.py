"""Drop 1 "build" (bars 9-16), high quality, v2 "grand": the first world she makes.

The road is a causeway of light stone blocks laid on floating rock islands 95 m above a desert;
the blocks ahead are still flying in. Stacks of stones rise from the sand toward the road
("stones going up section by section"), some still lifting apart at the top. A colossal
plus-shaped tower climbs from the desert past the road; a whole block city spreads on the sand
below, with a light pillar falling on it. Clouds drift between.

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
PLAIN_Y = -95.0
BLOCK_DEPTH = 1.3        # road stones are chunky; the top stays at y 0
FLY_FROM = 13.0          # path metres ahead of the head where blocks are still flying in
SKY = "#b9dcf7"

LOOK = {
    "bloom": 0.6, "bloom_threshold": 0.82, "bloom_tint": (1.0, 0.96, 0.92),
    "haze": "#c4e4fb", "haze_from": 0.4, "haze_max": 0.25,
    "shadow_tint": (0.84, 0.9, 1.0), "vignette": 0.06, "saturation": 1.5,
    "shafts": ((0.28, 0.04, 0.08), (0.45, 0.07, 0.06), (0.66, 0.03, 0.07)),
}


def mats():
    return {
        "stone_road": sc.stone_mat("pal_stone_light", "#eef2f6", "#dfe6ee", rough=0.6, scale=0.6, bump=0.12),
        "stone_l": sc.stone_mat("pal_stone_light2", "#cfdcef", "#bccde6", rough=0.7, scale=0.5),
        "stone_m": sc.stone_mat("pal_stone_mid", "#8eaedb", "#7b9bcb", rough=0.75, scale=0.5),
        "stone_d": sc.stone_mat("pal_stone_dark", "#6684b8", "#5874a8", rough=0.8, scale=0.5),
        "sand_l": sc.stone_mat("pal_sandstone_light", "#f3dcb8", "#e8cba2", rough=0.75, scale=0.4),
        "sand_m": sc.stone_mat("pal_sandstone_mid", "#e2b98a", "#d4a676", rough=0.8, scale=0.4),
        "sand_d": sc.stone_mat("pal_sandstone_dark", "#c48f68", "#b07b58", rough=0.85, scale=0.4),
        "rock": sc.stone_mat("pal_rock_under", "#b8a48e", "#8f7c6c", rough=0.85, scale=0.3, bump=0.4),
        "sand": sc.stone_mat("pal_sand", "#e9b47a", "#d99c62", rough=0.95, scale=0.04, bump=0.1),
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


def colossal_tower(M, base, rng, top_y=45.0, lh=5.0):
    """Plus-shaped tower of huge stones, narrowing upward; the top levels still floating into place."""
    gx, gz = base
    levels = int((top_y - PLAIN_Y) / lh)
    for i in range(levels):
        y0 = PLAIN_Y + i * lh
        f = 1.0 - i / (levels + 6)
        half = 3.0 + 4.0 * f
        lift = max(0, i - (levels - 5)) * 2.2
        core_mat = M["stone_m"] if i % 3 else M["stone_d"]
        stone_block("tower", gx - half, gx + half, gz - half, gz + half,
                    y0 + 0.08 + lift * 0.3, y0 + lh - 0.08 + lift * 0.3, core_mat, 0.25)
        for dx, dz in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            arm = (2.0 + 9.0 * f) * rng.uniform(0.7, 1.15)
            w = half * 0.75
            c = half + arm / 2 + 0.12
            jit = lift * rng.uniform(0.4, 1.2)
            ox, oz = gx + dx * (c + jit * 0.6), gz + dz * (c + jit * 0.6)
            hx, hz = (arm / 2, w) if dx else (w, arm / 2)
            o = stone_block("tower_arm", ox - hx, ox + hx, oz - hz, oz + hz, y0 + 0.12 + jit, y0 + lh - 0.12 + jit,
                            M["stone_l"] if (i + dx + dz) % 3 else M["stone_m"], 0.22)
            if lift:
                o.rotation_euler = (rng.uniform(-0.2, 0.2), rng.uniform(-0.2, 0.2), rng.uniform(-0.3, 0.3))
    top = PLAIN_Y + levels * lh
    for j in range(22):
        a = j / 22 * math.tau + rng.uniform(-0.2, 0.2)
        r = rng.uniform(12, 22)
        s = rng.uniform(1.0, 2.6)
        y = top + rng.uniform(-18, 8)
        o = stone_block("tower_float", gx + math.cos(a) * r - s, gx + math.cos(a) * r + s,
                        gz + math.sin(a) * r - s * 0.7, gz + math.sin(a) * r + s * 0.7, y - s * 0.6, y + s * 0.6,
                        rng.choice((M["stone_l"], M["stone_road"])), 0.15)
        o.rotation_euler = (rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0, 1))


def stone_stack(M, gx, gz, top_y, w, rng, warm=True, settled=False):
    """Stones stacked from the sand up to top_y; the top few are still rising apart."""
    y = PLAIN_Y - 1.0
    k = 0
    while y < top_y:
        lh = rng.uniform(2.5, 5.5) * (w / 5) ** 0.5
        if settled:
            lh = min(lh, top_y - y)
        gap = 0.06 if (settled or y + lh < top_y - 12) else rng.uniform(0.8, 2.6)
        ww = w * rng.uniform(0.82, 1.0)
        ox, oz = rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4)
        o = stone_block("stack", gx + ox - ww, gx + ox + ww, gz + oz - ww * rng.uniform(0.7, 1), gz + oz + ww,
                        y, y + lh, rng.choice((M["sand_l"], M["sand_m"], M["sand_m"], M["sand_d"]) if warm
                                              else (M["stone_l"], M["stone_m"], M["stone_d"])), 0.18)
        o.rotation_euler = (rng.uniform(-0.03, 0.03), rng.uniform(-0.03, 0.03), rng.uniform(-0.25, 0.25))
        if gap > 0.5:
            o.rotation_euler = (rng.uniform(-0.15, 0.15), rng.uniform(-0.15, 0.15), rng.uniform(-0.5, 0.5))
        y += lh + gap
        w *= rng.uniform(0.9, 1.0)
        k += 1


def floating_island(M, gx, gz, w, depth, rng):
    o = sc.rock("island", g2b(gx, -BLOCK_DEPTH - 0.3 * depth * 0.25, gz), 1.0, M["rock"], rng,
                squash=(w, w * rng.uniform(0.7, 1.0), depth), detail=4, strength=0.18, flat_top=True)
    o.rotation_euler = (0, 0, rng.uniform(0, math.tau))
    # flat_top keeps the top near z = +0.25*depth*0.15; push it under the road blocks
    o.location.z = -BLOCK_DEPTH - 0.27 * depth
    return o


def big_city(M, center, rng, n=260, radius=60.0):
    """Block city on the desert floor far below: towers of stacked cubes, teal roofs, warm windows."""
    cx, cz = center
    for i in range(n):
        r = radius * math.sqrt(rng.random())
        a = rng.uniform(0, math.tau)
        bx, bz = cx + math.cos(a) * r * 1.2, cz + math.sin(a) * r
        w, d = rng.uniform(2.0, 5.0), rng.uniform(2.0, 5.0)
        hgt = rng.uniform(5, 18) * (1.9 - r / radius) ** 1.3
        mat = rng.choice((M["sand_l"], M["sand_l"], M["sand_m"], M["stone_l"]))
        stone_block("city", bx - w, bx + w, bz - d, bz + d, PLAIN_Y - 1, PLAIN_Y + hgt, mat, 0.25)
        y = PLAIN_Y + hgt
        while rng.random() < 0.55:
            w, d = w * rng.uniform(0.55, 0.85), d * rng.uniform(0.55, 0.85)
            h2 = rng.uniform(2.5, 8)
            stone_block("city_up", bx - w, bx + w, bz - d, bz + d, y, y + h2,
                        rng.choice((M["sand_l"], M["stone_road"])), 0.2)
            y += h2
        stone_block("city_roof", bx - w * 0.6, bx + w * 0.6, bz - d * 0.6, bz + d * 0.6, y, y + rng.uniform(0.8, 2.0),
                    M["roof"], 0.15)
        if rng.random() < 0.5:
            wy = PLAIN_Y + hgt * rng.uniform(0.3, 0.7)
            stone_block("city_win", bx + w - 0.05, bx + w + 0.1, bz - 0.8, bz + 0.8, wy, wy + 1.4, M["glow"], 0.0)


def build_debris(M, head, samples, rng, n=60):
    """Stone blocks of every size hanging in the air, at every depth, never over the road."""
    for _ in range(n):
        da, dl = rng.uniform(-40, 70), rng.uniform(-45, 45)
        gx, gz = rel(head, da, dl)
        y = rng.uniform(-75, 14)
        s = rng.uniform(0.4, 3.2) * (1.0 if y > -20 else 1.6)
        if sc.hides_road(samples, gx, gz, y + s, s + 1.0) and y + s > -1.5:
            continue
        o = stone_block("chip", gx - s, gx + s, gz - s * rng.uniform(0.5, 1), gz + s * rng.uniform(0.5, 1),
                        y - s * 0.6, y + s * 0.6, rng.choice((M["stone_l"], M["stone_m"], M["stone_road"])), 0.06 * s)
        o.rotation_euler = (rng.uniform(0, 3), rng.uniform(0, 3), rng.uniform(0, 3))


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    bpy.context.scene.cycles.volume_bounces = 1
    bpy.context.scene.cycles.volume_step_rate = 4.0
    rng = random.Random(9)
    M = mats()
    M["road"], M["line"] = sc.road_mats()
    M["cloud"] = sc.vol_cloud_mat(emission=0.3, density=2.0)
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    build_road(M, pts, rng, HEAD_AT)
    build_line(M, pts)
    target = g2b(hx, 0.5, hz)
    # Floating rock islands carrying the settled part of the road.
    # A sandstone deck under the settled road, then pillars stacked up from the desert to carry it.
    rects, walked = [], 0.0
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if walked > HEAD_AT + FLY_FROM - 2:
            break
        e = b if walked + L <= HEAD_AT + FLY_FROM - 2 else sc.point_at(pts, HEAD_AT + FLY_FROM - 2)
        x0, x1 = sorted((a[0], e[0]))
        z0, z1 = sorted((a[1], e[1]))
        rects.append((x0 - 2.3, x1 + 2.3, z0 - 2.3, z1 + 2.3))
        walked += L
    sc.union_slab("deck", rects, -BLOCK_DEPTH - 3.2, -BLOCK_DEPTH - 0.04, M["sand_m"], 0.25)
    s = 3.0
    while s < HEAD_AT + FLY_FROM:
        x, z = sc.point_at(pts, s)
        stone_stack(M, x, z, -BLOCK_DEPTH - 3.25, rng.uniform(2.2, 3.0), rng, warm=True, settled=True)
        s += rng.uniform(8, 12)

    tx, tz = rel(head, 30.0, -34.0)
    colossal_tower(M, (tx, tz), rng)
    # Stacks of stones rising from the desert toward the road.
    placed, tries = [], 0
    while len(placed) < 13 and tries < 2000:
        tries += 1
        da, dl = rng.uniform(-45, 90), rng.uniform(-60, 60)
        w = rng.uniform(5.0, 11.0)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < w * 1.4 + 9:
            continue
        if math.hypot(gx - tx, gz - tz) < 30:
            continue
        if any(math.hypot(gx - p[0], gz - p[1]) < (w + p[2]) * 1.2 + 2 for p in placed):
            continue
        top = rng.uniform(-45, 22)
        if top > -1 and sc.hides_road(samples, gx, gz, top, w * 1.3):
            top = rng.uniform(-45, -8)
        stone_stack(M, gx, gz, top, w, rng)
        placed.append((gx, gz, w))
    print("STACKS", len(placed), tries)
    cx, cz = rel(head, 45.0, 28.0)
    big_city(M, (cx, cz), rng)
    sc.light_pillar(cx, cz, PLAIN_Y, height=500, radius=4.0, color="#fff6e4", strength=6.0)
    build_debris(M, head, samples, rng)
    for _ in range(6):
        da, dl = rng.uniform(-10, 80), rng.choice((-1, 1)) * rng.uniform(15, 55)
        gx, gz = rel(head, da, dl)
        sc.vol_cloud(rng, g2b(gx, rng.uniform(-55, -30), gz), rng.uniform(9, 15), M["cloud"], flat=0.45)

    plain = sc.ground("plain", M["sand"], rel(head, 40, 0), 600, PLAIN_Y - 0.6, amp=2.5, freq=0.02, res=220, seed=3)
    sc.motes(rng, 70, along=(head[0] - 25, head[0] + 40), lat=(head[1] - 20, head[1] + 20), height=(1.5, 20),
             color="#fff4e0", strength=7.0)

    sc.sky_and_sun(sky=SKY, sky_strength=1.05, sun="#fff1dc", sun_energy=5.0, toward=(0.25, 1.0), elevation=34)
    sc.height_fog("#9cc6ee", -22.0, PLAIN_Y - 5, max_f=0.55)
    sc.save_and_render("build", target, LOOK, wide_scale=110.0)


main()
