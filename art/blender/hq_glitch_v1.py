"""Chorus 2 "glitch" (bars 57-64), high quality: the black-and-white dead forest.

White road on black ground under a pale grey sky. Bare black trees branch off both sides; white
cubes hang in the air; one red cube, the only colour in the section, sits beside a key corner.
A distant light pillar. (Flicker and tearing are post effects in the game, background only.)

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


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(57)
    M = {
        "ground": sc.stone_mat("pal_black", "#111114", "#1c1c21", rough=0.8, scale=0.2, bump=0.2),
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

    sc.ground("ground", M["ground"], (hx, hz), 260, FLOOR_Y, amp=0.5, freq=0.15, res=160, seed=2,
              flat_near=(pts, 2.0))

    placed, tries = 0, 0
    while placed < 30 and tries < 3000:
        tries += 1
        da, dl = rng.uniform(-30, 26), rng.uniform(-20, 20)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < 3.5:
            continue
        hgt = rng.uniform(7, 14)
        if sc.hides_road(samples, gx, gz, hgt * 0.9, hgt * 0.35):
            continue
        dead_tree(M, (gx, gz), hgt, rng)
        placed += 1
    print("TREES", placed, tries)

    # Floating cubes (white, a few grey), never over the road.
    for _ in range(40):
        da, dl = rng.uniform(-26, 24), rng.uniform(-16, 16)
        gx, gz = rel(head, da, dl)
        y = rng.uniform(1.5, 9)
        s = rng.uniform(0.3, 1.1)
        if sc.dist_to_path(pts, gx, gz) < 2.5 or sc.hides_road(samples, gx, gz, y + s, s):
            continue
        o = hq.rounded_box("cube", (s, s, s), g2b(gx, y, gz), s * 0.06, M["white"] if rng.random() < 0.8 else M["grey"])
        o.rotation_euler = (rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(0, 1))
    # The one red cube, beside the corner just ahead of the head.
    cx, cz = sc.point_at(pts, HEAD_AT + 9.0)
    a, l = to_along_lat(cx, cz)
    rx, rz = at(a + 0.5, l + 2.8)
    red = hq.rounded_box("red_cube", (0.9, 0.9, 0.9), g2b(rx, 0.9, rz), 0.05, M["red"])
    red.rotation_euler = (0.3, 0.2, 0.6)

    px, pz = rel(head, 30, 8)
    sc.light_pillar(px, pz, FLOOR_Y, height=300, radius=1.4, color="#ffffff", strength=6.0)

    sc.motes(rng, 60, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 12),
             color="#ffffff", strength=5.0)
    sc.sky_and_sun(sky="#d8d8dc", sky_strength=1.3, sun="#ffffff", sun_energy=3.0, toward=(0.5, 0.9), elevation=38)
    sc.depth_fog("#d8d8dc", hq.CAM_DIST + 4, hq.CAM_DIST + 50, max_f=0.55,
                 skip=("pal_road", "pal_line", "pal_mote", "pal_beam", "pal_red"))
    sc.save_and_render("glitch", target, LOOK)


main()
