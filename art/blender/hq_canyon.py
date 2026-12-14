"""Verse 1 "canyon" (bars 17-24), high quality, v2 "grand": the road walks a rock fin over a vast canyon.

The road runs along the flat top of a narrow fin of layered red rock that drops 75 m to the canyon
floor, where a turquoise river winds between sand bars and trees. Huge layered buttes rise from
the floor on every side, some above the road; cumulus clouds drift inside the canyon below the
road; a big tree stands on a slender column next to the road; a light pillar falls on a far butte.
Everything below the road can be as big and dense as we like: it can never cover the road.

blender -b -P hq_canyon.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402

import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
FLOOR_Y = -75.0
SKY = "#a9d4f7"
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.55, "bloom_threshold": 0.84, "bloom_tint": (1.0, 0.94, 0.88),
    "haze": "#cfe6fb", "haze_from": 0.35, "haze_max": 0.3,
    "shadow_tint": (0.86, 0.88, 1.0), "vignette": 0.07, "saturation": 1.4,
    "shafts": ((0.3, 0.04, 0.07), (0.5, 0.06, 0.05), (0.7, 0.03, 0.06)),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def mats():
    return {
        "rock": sc.strata_mat("pal_rock_red", ["#a8584a", "#d9775a", "#f0a983", "#d9775a", "#e88f6a", "#b9634e",
                                               "#f2b48c", "#c46a50"], scale=0.09, distortion=0.5),
        "rock_top": sc.stone_mat("pal_rock_top", "#a9b86a", "#d9a272", rough=0.9, scale=0.08, bump=0.3),
        "floor": sc.stone_mat("pal_canyon_sand", "#e8b27e", "#9db66a", rough=0.95, scale=0.02, bump=0.15),
        "water": hq.pbr("pal_river", "#5fd0c8", rough=0.06, transmission=0.6, ior=1.33),
        "bush": sc.leaf_mat("pal_bush", "#6fae5a", "#4f9a50"),
        "leaf": sc.leaf_mat("pal_leaf", "#4fae4a", "#86c95a"),
        "bark": hq.pbr("pal_bark", "#8a6248", rough=0.8),
        "bird": hq.pbr("pal_bird", "#fff8f0", rough=0.6),
        "cloud": sc.vol_cloud_mat(emission=0.28, density=2.2),
    }


def rock_fin(M, pts, s_from, s_to):
    """The fin under the road: stacked strata, each wider than the one above, roughened into rock."""
    layers = []
    rng = random.Random(3)
    y = -0.3
    w = 2.3
    k = 0
    while y > FLOOR_Y - 2:
        lh = rng.uniform(5.5, 9.0)
        rects, walked = [], 0.0
        for a, b in zip(pts, pts[1:]):
            L = abs(b[0] - a[0]) + abs(b[1] - a[1])
            if walked + L >= s_from and walked <= s_to:
                x0, x1 = sorted((a[0], b[0]))
                z0, z1 = sorted((a[1], b[1]))
                rects.append((x0 - w, x1 + w, z0 - w, z1 + w))
            walked += L
        o = sc.union_slab(f"fin{k}", rects, y - lh, y, M["rock"], 0.01)
        o.modifiers.clear()
        layers.append(o)
        y -= lh
        w += rng.uniform(0.1, 0.55)
        k += 1
    bpy.ops.object.select_all(action="DESELECT")
    for o in layers:
        o.select_set(True)
    bpy.context.view_layer.objects.active = layers[0]
    bpy.ops.object.join()
    fin = bpy.context.active_object
    fin.name = "rock_fin"
    fin.data.materials.append(M["rock_top"])
    sc.roughen(fin, voxel=0.75, strength=1.3, noise_scale=3.5, keep_above=-1.0)
    return fin


def floor_and_river(M, head):
    """Canyon floor with a winding river channel; returns the river's lateral offset function."""
    cx, cz = rel(head, 20, 0)
    fl = sc.ground("canyon_floor", M["floor"], (cx, cz), 520, FLOOR_Y, amp=1.2, freq=0.03, res=260, seed=7)

    def river_lat(al):
        return head[1] + 16 + 10 * math.sin((al - head[0]) * 0.045) + 4 * math.sin((al - head[0]) * 0.11)

    for v in fl.data.vertices:
        gx, gz = v.co.x, -v.co.y
        al, la = to_along_lat(gx, gz)
        d = abs(la - river_lat(al))
        if d < 9:
            v.co.z -= 3.2 * (1 - (d / 9) ** 2)
    fl.data.update()
    bpy.ops.mesh.primitive_plane_add(size=520, location=g2b(cx, FLOOR_Y - 1.0, cz))
    bpy.context.active_object.data.materials.append(M["water"])
    return river_lat


def bird(M, center, span, rng):
    bm = bmesh.new()
    pts = [(-span, 0.15 * span, 0.25 * span), (-span * 0.45, 0.05 * span, 0.08 * span), (0, 0, 0),
           (span * 0.45, 0.05 * span, 0.08 * span), (span, 0.15 * span, 0.25 * span)]
    back = [(x, y + 0.18 * span * (1 - abs(x) / span), z) for x, y, z in pts]
    a = [bm.verts.new(p) for p in pts]
    b = [bm.verts.new(p) for p in back]
    for i in range(4):
        bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    o = hq.mesh_obj("bird", bm, [M["bird"]], smooth=True)
    o.location = center
    o.rotation_euler = (0, 0, rng.uniform(0, math.tau))
    o.modifiers.new("solid", "SOLIDIFY").thickness = 0.04 * span


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    bpy.context.scene.cycles.volume_bounces = 1
    bpy.context.scene.cycles.volume_step_rate = 4.0
    rng = random.Random(17)
    M = mats()
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)
    samples = sc.road_samples(pts)

    rock_fin(M, pts, 0.0, 110.0)
    river_lat = floor_and_river(M, head)

    # Huge buttes rising from the canyon floor. Tops above the road only where they cannot cover it.
    placed, tries = [], 0
    while len(placed) < 42 and tries < 3000:
        tries += 1
        da = rng.uniform(-50, 110)
        side = rng.choice((-1, 1))
        dl = side * rng.uniform(12, 70)
        R = rng.uniform(4.5, 12)
        top = rng.uniform(-35, 30)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < R * 1.35 + 4:
            continue
        if any(math.hypot(da - p[0], dl - p[1]) < (R + p[2]) * 1.05 + 2 for p in placed):
            continue
        if abs(dl - (river_lat(head[0] + da) - head[1])) < R * 1.3 + 3:
            continue
        if top > -0.5 and sc.hides_road(samples, gx, gz, top, R * 1.3):
            top = rng.uniform(-30, -6)
        b = sc.mesa("butte", (gx, gz), FLOOR_Y - 2, R, top - FLOOR_Y + 2, M["rock"], rng,
                    layers=rng.randint(6, 10), n=96, top_mat=M["rock_top"], bevel=0)
        sc.roughen(b, voxel=max(0.6, R / 14), strength=R * 0.07, noise_scale=R * 0.3)
        placed.append((da, dl, R, top))
        # A little life on the summit: shrubs, sometimes a small tree.
        for _ in range(rng.randint(2, 6)):
            a2, r2 = rng.uniform(0, math.tau), R * 0.55 * math.sqrt(rng.random())
            bx, bz = gx + math.cos(a2) * r2, gz + math.sin(a2) * r2
            sz = rng.uniform(0.8, 1.8)
            if top + sz < 0 or not sc.hides_road(samples, bx, bz, top + sz * 1.4, sz):
                sc.bush("summit_bush", g2b(bx, top + sz * 0.25, bz), sz, M["bush"], rng)
        if top < -3 and rng.random() < 0.35:
            sc.big_tree("summit_tree", (gx, gz), top - 0.3, rng.uniform(6, 9), M["bark"], M["leaf"], rng,
                        spread=1.0, clumps=40)
    print("BUTTES", len(placed), tries)

    # Slender column right beside the road carrying the big tree.
    cda, cdl = -4.0, 12.5
    cx, cz = rel(head, cda, cdl)
    while sc.dist_to_path(pts, cx, cz) < 9.5:
        cdl += 0.5
        cx, cz = rel(head, cda, cdl)
    col = sc.mesa("tree_column", (cx, cz), FLOOR_Y - 2, 5.0, -1.2 - FLOOR_Y + 2, M["rock"], rng, layers=9, n=64,
                  top_mat=M["rock_top"], bevel=0)
    sc.roughen(col, voxel=0.6, strength=0.6, noise_scale=2.5, keep_above=-2.0)
    sc.big_tree("tree", (cx, cz), -1.3, 14.0, M["bark"], M["leaf"], rng, spread=1.15, clumps=120)

    # Light pillar on a far butte (a new world rising inside its beam).
    far = max(placed, key=lambda p: p[0] - abs(p[1]) * 0.5)
    px, pz = rel(head, far[0], far[1])
    sc.light_pillar(px, pz, far[3], height=400, radius=3.0, color="#fff3dc", strength=6.0)

    # Trees and shrubs along the river far below.
    for _ in range(160):
        da = rng.uniform(-40, 100)
        rl = river_lat(head[0] + da) - head[1]
        dl = rl + rng.choice((-1, 1)) * rng.uniform(6, 14)
        gx, gz = rel(head, da, dl)
        s = rng.uniform(1.2, 2.8)
        sc.bush("riverbush", g2b(gx, FLOOR_Y + s * 0.3, gz), s, M["bush"], rng)

    # Clouds drifting inside the canyon, under the road; birds gliding below.
    for _ in range(5):
        da, dl = rng.uniform(-10, 80), rng.choice((-1, 1)) * rng.uniform(18, 50)
        gx, gz = rel(head, da, dl)
        sc.vol_cloud(rng, g2b(gx, rng.uniform(-48, -30), gz), rng.uniform(8, 13), M["cloud"], flat=0.45)
    for _ in range(14):
        da, dl = rng.uniform(-20, 40), rng.uniform(-25, 25)
        gx, gz = rel(head, da, dl)
        bird(M, g2b(gx, rng.uniform(-30, -12), gz), rng.uniform(0.5, 0.9), rng)

    sc.motes(rng, 50, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(1, 14),
             color="#fff1dc", strength=6.0)
    sc.sky_and_sun(sky=SKY, sky_strength=1.0, sun="#ffe6c8", sun_energy=5.5, toward=(0.25, 1.0), elevation=30)
    sc.height_fog("#9cc4ea", -10.0, FLOOR_Y - 5, max_f=0.42)
    sc.save_and_render("canyon", target, LOOK, wide_scale=110.0)


main()
