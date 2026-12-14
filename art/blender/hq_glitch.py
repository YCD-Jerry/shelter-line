"""Chorus 2 "glitch" (bars 57-64), high quality, v2 "grand": the black-and-white abyss forest.

The white road runs on a narrow black rock fin over an abyss filled with pale grey mist. Giant
bare black trees rise from 90 m below; their crowns spread under the road like ink. White cubes
hang at every depth; one red cube, the only colour in the section, sits beside a key corner. A
distant light pillar. (Flicker and tearing are post effects in the game, background only.)

blender -b -P hq_glitch.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
FLOOR_Y = -0.4
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.5, "bloom_threshold": 0.85, "bloom_tint": (1.0, 1.0, 1.0),
    "haze": "#e8e8ea", "haze_from": 0.45, "haze_max": 0.45,
    "shadow_tint": (1.0, 1.0, 1.0), "vignette": 0.14, "saturation": 1.0, "shafts": (),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def branch(M, start, direction, length, radius, depth, rng, out):
    """Recursive bare branch: a slightly bent tube, then 2-3 thinner children."""
    d = direction.normalized()
    side = d.cross(Vector((0, 0, 1)))
    if side.length < 1e-3:
        side = Vector((1, 0, 0))
    side.normalize()
    mid = start + d * length * 0.5 + side * rng.uniform(-0.15, 0.15) * length
    end = start + d * length + Vector((0, 0, rng.uniform(-0.05, 0.1))) * length
    c = hq.tube_curve("branch", [tuple(start), tuple(mid), tuple(end)], radius, M["bark"], res=4)
    for p, r in zip(c.data.splines[0].points, (1.0, 0.82, 0.62)):
        p.radius = r
    out.append(c)
    if depth == 0:
        return
    for _ in range(rng.choice((2, 2, 3))):
        a = rng.uniform(0, math.tau)
        tilt = rng.uniform(0.35, 0.8)
        nd = (d * math.cos(tilt) + (side * math.cos(a) + d.cross(side) * math.sin(a)) * math.sin(tilt))
        nd.z = abs(nd.z) * 0.8 + 0.15
        branch(M, end, nd, length * rng.uniform(0.55, 0.75), radius * 0.62, depth - 1, rng, out)


def dead_tree(M, base_g, height, rng):
    out = []
    branch(M, g2b(base_g[0], FLOOR_Y - 0.5, base_g[1]), Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1), 1)),
           height * 0.45, height * 0.035, 4, rng, out)
    return out


def fin(M, pts, s_to):
    rects, walked = [], 0.0
    layers = []
    y, w = -0.3, 1.9
    k = 0
    r = random.Random(5)
    while y > -95:
        lh = r.uniform(6, 10)
        rects = []
        walked = 0.0
        for a, b in zip(pts, pts[1:]):
            L = abs(b[0] - a[0]) + abs(b[1] - a[1])
            if walked <= s_to:
                x0, x1 = sorted((a[0], b[0]))
                z0, z1 = sorted((a[1], b[1]))
                rects.append((x0 - w, x1 + w, z0 - w, z1 + w))
            walked += L
        o = sc.union_slab(f"fin{k}", rects, y - lh, y, M["ground"], 0.01)
        o.modifiers.clear()
        layers.append(o)
        y -= lh
        w += r.uniform(0.0, 0.5)
        k += 1
    bpy.ops.object.select_all(action="DESELECT")
    for o in layers:
        o.select_set(True)
    bpy.context.view_layer.objects.active = layers[0]
    bpy.ops.object.join()
    f = bpy.context.active_object
    sc.roughen(f, voxel=0.7, strength=1.1, noise_scale=3.0, keep_above=-1.0)
    return f


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(57)
    M = {
        "ground": sc.stone_mat("pal_black", "#111114", "#1c1c21", rough=0.8, scale=0.2, bump=0.3),
        "bark": hq.pbr("pal_black_bark", "#141417", rough=0.7),
        "white": hq.pbr("pal_white", "#f2f2f2", rough=0.4, emit="#ffffff", emit_strength=0.25),
        "grey": hq.pbr("pal_grey", "#8a8a90", rough=0.5),
        "red": hq.pbr("pal_red", "#e0342a", rough=0.35, emit="#e0342a", emit_strength=0.6),
    }
    road_m = hq.pbr("pal_road", "#ffffff", rough=0.35, emit="#ffffff", emit_strength=0.35)
    line_m = hq.pbr("pal_line", "#ff86b0", rough=0.35, emit="#ff86b0", emit_strength=0.3)
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)
    samples = sc.road_samples(pts)

    fin(M, pts, 110.0)
    sc.ground("abyss_floor", M["ground"], rel(head, 20, 0), 500, -96, amp=3.0, freq=0.03, res=120, seed=2)

    # Giant dead trees rising from the abyss; crowns stay below the road unless far from it.
    placed, tries = [], 0
    while len(placed) < 16 and tries < 1500:
        tries += 1
        da, dl = rng.uniform(-40, 90), rng.choice((-1, 1)) * rng.uniform(10, 60)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < 9:
            continue
        if any(math.hypot(gx - p[0], gz - p[1]) < 16 for p in placed):
            continue
        hgt = rng.uniform(60, 95)
        top = -96 + hgt
        if top > -3 and sc.hides_road(samples, gx, gz, top, hgt * 0.35):
            hgt = rng.uniform(55, 85)
        out = []
        branch(M, g2b(gx, -97, gz), Vector((rng.uniform(-0.1, 0.1), rng.uniform(-0.1, 0.1), 1)),
               hgt * 0.42, hgt * 0.03, 5, rng, out)
        placed.append((gx, gz))
    print("TREES", len(placed), tries)

    # Cubes at every depth, never over the road.
    for _ in range(90):
        da, dl = rng.uniform(-35, 80), rng.uniform(-45, 45)
        gx, gz = rel(head, da, dl)
        y = rng.uniform(-80, 10)
        s = rng.uniform(0.4, 3.5)
        if y + s > -1 and (sc.dist_to_path(pts, gx, gz) < 3 or sc.hides_road(samples, gx, gz, y + s, s)):
            continue
        o = hq.rounded_box("cube", (s, s, s), g2b(gx, y, gz), s * 0.05, M["white"] if rng.random() < 0.85 else M["grey"])
        o.rotation_euler = (rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0, 1))
    cx, cz = sc.point_at(pts, HEAD_AT + 9.0)
    a, l = to_along_lat(cx, cz)
    rx, rz = at(a + 0.5, l + 2.8)
    red = hq.rounded_box("red_cube", (0.9, 0.9, 0.9), g2b(rx, 0.9, rz), 0.05, M["red"])
    red.rotation_euler = (0.3, 0.2, 0.6)

    px, pz = rel(head, 60, 20)
    sc.light_pillar(px, pz, -96, height=500, radius=3.0, color="#ffffff", strength=6.0)
    sc.motes(rng, 60, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 12),
             color="#ffffff", strength=5.0)
    sc.sky_and_sun(sky="#d8d8dc", sky_strength=1.3, sun="#ffffff", sun_energy=3.0, toward=(0.3, 1.0), elevation=38)
    sc.height_fog("#dcdce0", -6.0, -90.0, max_f=0.9, skip=("pal_road", "pal_line", "pal_mote", "pal_beam", "pal_red"))
    sc.save_and_render("glitch", target, LOOK, wide_scale=110.0)


main()
