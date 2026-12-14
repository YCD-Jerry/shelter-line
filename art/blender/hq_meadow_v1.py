"""Drop 2 "meadow" (bars 33-48), high quality: grass slopes, stone pillars, the swing tree.

The road crosses a rolling meadow of real grass blades with scattered flowers. Tall pale stone
pillars with grassy tops stand on the left (down-screen, clear of the road); a huge tree with a
swing stands on the right. Cloud shadows drift over the grass.

blender -b -P hq_meadow.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
SKY = "#9cc8f2"
H = math.sqrt(0.5)
GRASS = int(os.environ.get("HQ_GRASS", "220000"))

LOOK = {
    "bloom": 0.6, "bloom_threshold": 0.82, "bloom_tint": (1.0, 0.97, 0.9),
    "haze": "#d2ecfb", "haze_from": 0.45, "haze_max": 0.38,
    "shadow_tint": (0.86, 0.92, 1.0), "vignette": 0.07, "saturation": 1.4,
    "shafts": ((0.28, 0.04, 0.08), (0.46, 0.06, 0.06), (0.66, 0.03, 0.07)),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def mats():
    return {
        "ground": sc.stone_mat("pal_grass_dark", "#7cbf63", "#69ad55", rough=0.9, scale=0.08, bump=0.05),
        "blade": sc.grass_mat("pal_grass_light", "#4f9a48", "#b4dd8f", "#d2e98f"),
        "stone": sc.strata_mat("pal_stone", ["#e6cdb9", "#f0dccb", "#f7e9dc", "#e2c6b0"], scale=0.3, distortion=2.0),
        "stone_top": sc.stone_mat("pal_stone_moss", "#8cc46c", "#74b05c", rough=0.9, scale=0.3),
        "leaf": sc.leaf_mat("pal_leaf", "#3f9a55", "#7cc35e"),
        "bark": hq.pbr("pal_bark", "#9b7b68", rough=0.8),
        "rope": hq.pbr("pal_rope", "#e9dcc4", rough=0.9),
        "seat": hq.pbr("pal_seat", "#c99a72", rough=0.6),
        "petal_w": hq.pbr("pal_flower_white", "#ffffff", rough=0.6, sheen=0.5),
        "petal_y": hq.pbr("pal_flower_yellow", "#ffe07a", rough=0.6, sheen=0.5),
        "petal_p": hq.pbr("pal_flower_pink", "#ffb3cf", rough=0.6, sheen=0.5),
        "heart": hq.pbr("pal_flower_heart", "#f6c453", rough=0.6),
        "cloud": hq.pbr("pal_cloud", "#ffffff", rough=1.0),
    }


def swing(M, top, drop, width=1.6):
    """Two ropes from a low branch and a wooden seat; top = Blender Vector of the branch midpoint."""
    for s in (-1, 1):
        a = top + g2b(s * width / 2 * H, 0, s * width / 2 * -H)
        b = a + g2b(0, -drop, 0)
        hq.tube_curve("rope", [tuple(a), tuple(b)], 0.035, M["rope"])
    seat_c = top + g2b(0, -drop - 0.06, 0)
    seat = hq.rounded_box("seat", (width + 0.3, 0.5, 0.1), seat_c, 0.04, M["seat"])
    seat.rotation_euler = (0, 0, math.radians(45))
    hq.tube_curve("swing_branch", [tuple(top + g2b(-width * H, 0.1, width * H)), tuple(top + g2b(width * H, 0, -width * H))],
                  0.16, M["bark"])


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(33)
    M = mats()
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    ground = sc.ground("meadow", M["ground"], rel(head, 0, 0), 200, FLOOR_Y, amp=1.3, freq=0.11, res=220, seed=8,
                       flat_near=(pts, 2.2))
    hc = (hx, hz)
    sc.road_weight_group(ground, pts, "grass", 1.35, 2.6, center=hc, radius=48)
    sc.road_weight_group(ground, pts, "flowers", 2.2, 5.0, center=hc, radius=40)
    sc.scatter(ground, sc.blade_card(M["blade"]), GRASS // 6, 0.85, size_random=0.7, tilt=0.35, group="grass", seed=2,
               children=6, child_radius=0.35)
    for k, key in enumerate(("petal_w", "petal_y", "petal_p")):
        card = sc.flower_card(M[key], M["heart"], name="flower_" + key)
        sc.scatter(ground, card, 500, 0.75, size_random=0.35, tilt=0.15, group="flowers", seed=10 + k)

    # Stone pillars on the left, down-screen, clear of the road.
    for da, dl, R, Ht in ((-16, -9.0, 2.6, 15.0), (-6, -11.5, 2.0, 10.0), (-24, -13.5, 3.2, 20.0), (8, -15, 2.4, 12.0)):
        gx, gz = rel(head, da, dl)
        while sc.dist_to_path(pts, gx, gz) < R * 1.4 + 2.5:
            dl -= 0.6
            gx, gz = rel(head, da, dl)
        sc.mesa("pillar", (gx, gz), FLOOR_Y - 1.0, R, Ht, M["stone"], rng, layers=4, n=40, top_mat=M["stone_top"])
        top = sc.bush("pillar_grass", g2b(gx, FLOOR_Y - 1.0 + Ht + 0.15, gz), R * 0.75, M["leaf"], rng)
        top.scale = (1.0, 1.0, 0.35)

    # The swing tree on the right.
    tx, tz = rel(head, -4.0, 8.0)
    while sc.dist_to_path(pts, tx, tz) < 6.5:
        tz += 0.4
        tx -= 0.4
    sc.big_tree("tree", (tx, tz), FLOOR_Y, 17.0, M["bark"], M["leaf"], rng, spread=1.2, clumps=130)
    # Swing on the road side of the trunk, hanging from a low branch.
    toward = g2b(H, 0, -H).normalized()    # screen-left, toward the road
    top = g2b(tx, FLOOR_Y + 7.0, tz) + toward * 4.6
    hq.tube_curve("swing_limb", [tuple(g2b(tx, FLOOR_Y + 6.2, tz)), tuple(top + g2b(0, 0.3, 0))], 0.28, M["bark"])
    swing(M, top, 5.4)

    for k in range(4):
        ux, uz = rel(head, rng.uniform(-15, 25), rng.uniform(-30, 30))
        sc.cumulus(rng, g2b(ux, 36 + rng.uniform(0, 8), uz), rng.uniform(6, 10), M["cloud"])
    sc.motes(rng, 50, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(1, 12),
             color="#fffbe6", strength=6.0)
    sc.sky_and_sun(sky=SKY, sky_strength=1.15, sun="#fff3dc", sun_energy=4.4, toward=(0.45, 0.9), elevation=40)
    sc.depth_fog("#d6ecf8", hq.CAM_DIST + 6, hq.CAM_DIST + 50, max_f=0.5)
    sc.save_and_render("meadow", target, LOOK)


main()
