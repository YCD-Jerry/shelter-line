"""Verse 1 "canyon" (bars 17-24), high quality: red sandstone canyon.

The road runs along the sandy canyon floor between two rows of layered red buttes. A big green
tree stands on a low butte on the right rim; a light pillar falls on a far butte where a new one
is rising. Low shrubs line the road.

blender -b -P hq_canyon.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
FLOOR_Y = -0.4
SKY = "#8fc4f2"
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.55, "bloom_threshold": 0.84, "bloom_tint": (1.0, 0.94, 0.88),
    "haze": "#bfe0fa", "haze_from": 0.42, "haze_max": 0.4,
    "shadow_tint": (0.86, 0.88, 1.0), "vignette": 0.07, "saturation": 1.45,
    "shafts": ((0.3, 0.04, 0.07), (0.5, 0.06, 0.05), (0.7, 0.03, 0.06)),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def mats():
    return {
        "rock": sc.strata_mat("pal_rock_red", ["#a8584a", "#d9775a", "#f0a983", "#d9775a", "#e88f6a", "#b9634e"]),
        "rock_far": sc.strata_mat("pal_rock_light", ["#c9765e", "#eaa07c", "#f4bc98", "#e3906d"]),
        "rock_top": sc.stone_mat("pal_rock_top", "#e7a77f", "#d48e68", rough=0.9, scale=0.2),
        "sand": sc.stone_mat("pal_canyon_sand", "#f5bd8a", "#eaa676", rough=0.95, scale=0.05, bump=0.12),
        "bush": sc.leaf_mat("pal_bush", "#7fb06a", "#5d9a58"),
        "leaf": sc.leaf_mat("pal_leaf", "#58b04f", "#86c95a"),
        "bark": hq.pbr("pal_bark", "#8a6248", rough=0.8),
        "pebble": sc.stone_mat("pal_pebble", "#c97c62", "#a8604e", rough=0.85, scale=0.8),
        "cloud": hq.pbr("pal_cloud", "#ffffff", rough=1.0, sheen=0.5),
    }


def clear_of_road(pts, gx, gz, need):
    return sc.dist_to_path(pts, gx, gz) >= need


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(17)
    M = mats()
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # Canyon walls: two rows of buttes, pushed outward until their foot clears the road by 3 m.
    placed = []
    rows = [(-1, da) for da in (-30, -16, -3, 10, 24)] + [(1, da) for da in (-26, 16, 29)]
    for side, da in rows:
        R = rng.uniform(5.5, 8.5)
        Ht = rng.uniform(9, 17)
        dl = side * (R * 1.3 + 4.5)
        for _ in range(40):
            gx, gz = rel(head, da, dl)
            if clear_of_road(pts, gx, gz, R * 1.35 + 3.0):
                break
            dl += side * 0.8
        dl += side * rng.uniform(0, 2)
        gx, gz = rel(head, da, dl)
        placed.append((da, dl, R, Ht))
        sc.mesa("mesa", (gx, gz), FLOOR_Y - 0.3, R, Ht, M["rock"], rng, layers=rng.choice((4, 5, 6)),
                top_mat=M["rock_top"])
    # Further out: taller, paler buttes.
    for side, da in ((-1, -8), (-1, 16), (1, -2), (1, 22)):
        R = rng.uniform(8, 12)
        dl = side * rng.uniform(24, 30)
        gx, gz = rel(head, da, dl)
        sc.mesa("mesa_far", (gx, gz), FLOOR_Y - 0.3, R, rng.uniform(16, 24), M["rock_far"], rng, layers=6,
                top_mat=M["rock_top"])

    # Big tree on a low butte on the right rim (the road drifts left as it climbs the screen).
    tda, tdl = -5.0, 7.0
    tx, tz = rel(head, tda, tdl)
    while not clear_of_road(pts, tx, tz, 6.5):
        tdl += 0.5
        tx, tz = rel(head, tda, tdl)
    sc.mesa("tree_butte", (tx, tz), FLOOR_Y - 0.3, 3.4, 3.0, M["rock"], rng, layers=2, top_mat=M["rock_top"])
    for da2, dl2, R2, H2 in ((-14, 12, 5.0, 7.0), (4, 13, 4.5, 6.0)):
        gx2, gz2 = rel(head, da2, tdl + dl2 - 7.0)
        sc.mesa("rim", (gx2, gz2), FLOOR_Y - 0.3, R2, H2, M["rock"], rng, layers=3, top_mat=M["rock_top"])
    sc.big_tree("tree", (tx, tz), FLOOR_Y + 2.7, 14.0, M["bark"], M["leaf"], rng, spread=1.1)

    # Light pillar on a far right butte (a new one rising inside it).
    pda, pdl = 20.0, 10.0
    px, pz = rel(head, pda, pdl)
    while not clear_of_road(pts, px, pz, 8.0):
        pdl += 0.8
        px, pz = rel(head, pda, pdl)
    sc.mesa("rising", (px, pz), FLOOR_Y - 6.0, 4.5, 9.0, M["rock"], rng, layers=3, top_mat=M["rock_top"])
    sc.light_pillar(px, pz, FLOOR_Y, height=300, radius=1.6, color="#fff3dc", strength=6.0)

    # Shrubs and pebbles along the canyon floor, off the road.
    for _ in range(90):
        da, dl = rng.uniform(-28, 30), rng.uniform(-12, 12)
        gx, gz = rel(head, da, dl)
        d = sc.dist_to_path(pts, gx, gz)
        if d < 1.6:
            continue
        if rng.random() < 0.6:
            s = rng.uniform(0.35, 0.9) if d < 4 else rng.uniform(0.5, 1.3)
            sc.bush("bush", g2b(gx, FLOOR_Y + s * 0.4, gz), s, M["bush"], rng)
        else:
            s = rng.uniform(0.15, 0.45)
            sc.rock("pebble", g2b(gx, FLOOR_Y + s * 0.2, gz), s, M["pebble"], rng, squash=(1, 0.8, 0.6), detail=2)

    floor = sc.ground("floor", M["sand"], rel(head, 0, 0), 260, FLOOR_Y, amp=0.6, freq=0.12, res=200, seed=5,
                      flat_near=(pts, 2.5))
    floor.visible_shadow = False

    # A few cumulus clouds high above, catching the sun (their shadows drift over the canyon).
    for k in range(3):
        ux, uz = rel(head, rng.uniform(-10, 25), rng.uniform(-30, 30))
        sc.cumulus(rng, g2b(ux, 34 + rng.uniform(0, 8), uz), rng.uniform(6, 9), M["cloud"])

    sc.motes(rng, 50, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(1, 14),
             color="#fff1dc", strength=6.0)
    sc.sky_and_sun(sky=SKY, sky_strength=1.1, sun="#ffe9cf", sun_energy=4.6, toward=(0.5, 0.9), elevation=42)
    sc.depth_fog("#cfe3f4", hq.CAM_DIST + 8, hq.CAM_DIST + 60, max_f=0.55)
    sc.save_and_render("canyon", target, LOOK)


main()
