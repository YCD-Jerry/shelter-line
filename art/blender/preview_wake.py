"""Preview of the intro (wake): the glass-dome bedroom at night (portrait) and in the morning (landscape).

Run after wake_kit.py and import_kenney.py:  blender -b -P art/blender/preview_wake.py
Writes art/previews/wake_portrait.png (night, line leaving the tablet on the bed) and
art/previews/wake_landscape.png (morning, line reaching the glass wall, sky and clouds outside).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402

import lowpoly as lp  # noqa: E402
import preview_lib as pv  # noqa: E402
from preview_lib import at, g2b, place  # noqa: E402

FLOOR_Y = -6.5          # room floor; the blanket top ends just under the road (y = 0)
DOME_AT = (34.0, 0.0)   # dome centre (along, lateral) from the tablet
DOME_R = 60.0
SEGMENTS = [5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 5.4, 3.6, 3.6, 1.8, 5.4, 5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 3.6,
            5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 5.4, 3.6, 3.6, 3.6, 5.4, 3.6, 3.6, 5.4, 3.6, 3.6] * 2

NIGHT = {
    "road": "#fff3ea", "line": "#ff86ad", "floor": "#4b4374",
    "fog_low": "#3b3566", "sky_top": "#1f1d40", "backdrop": "#1b1936",
    "ambient": "#7d78b8", "ambient_strength": 0.55, "sun_strength": 0.7, "sun_color": "#c9d4ff",
    "haze_from": 0.7, "haze_max": 0.7, "lamp_power": 9000.0,
}
DAY = {
    "road": "#fff7ea", "line": "#ff86ad", "floor": "#e2c2a3",
    "fog_low": "#e9f3fb", "sky_top": "#a9d2f5", "backdrop": "#cfe6f7",
    "ambient": "#dbe8f5", "ambient_strength": 0.6, "sun_strength": 2.2, "sun_color": "#ffffff",
    "haze_from": 0.66, "haze_max": 0.75, "lamp_power": 0.0,
}


def blobs(name, centers, rng, color, r_range, squash=0.6):
    bm = bmesh.new()
    for c in centers:
        lp.add_blob(bm, c, rng.uniform(*r_range), rng, subdiv=1, squash=squash, amount=0.15)
    return lp.new_object(name, bm, [lp.palette_material(name, color)])


def build(look, head_at):
    lp.reset_scene()
    pv.render_settings()
    pts = pv.path_points(SEGMENTS)
    hx, hz = pv.point_at(pts, head_at)
    road_mat = lp.palette_material("pal_road", look["road"])
    line_mat = lp.palette_material("pal_line", look["line"])
    pv.build_road_and_line(pts, head_at, road_mat, line_mat)

    # Floor: a disc inside the dome. Outside the dome there is only sky.
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, segments=48, radius=DOME_R)
    floor = lp.new_object("floor", bm, [lp.palette_material("pal_floor", look["floor"])])
    dx, dz = at(*DOME_AT)
    floor.location = g2b(dx, FLOOR_Y, dz)

    m = {n: pv.import_glb(n) for n in ("wake_dome", "wake_bed", "wake_pillow_heart", "wake_tablet",
                                         "wake_lamp", "wake_nightstand", "wake_plant", "wake_rug",
                                         "wake_bookcase", "wake_box")}
    q = -math.pi / 4  # bed head toward the left of the screen
    place(m["wake_dome"], dx, dz, y=FLOOR_Y)
    place(m["wake_bed"], *at(5.0, -2.0), y=FLOOR_Y, rot=q)
    place(m["wake_tablet"], *at(0.0, 0.0), y=FLOOR_Y + 5.72 + 0.32, rot=q + 0.15)
    for k, along in enumerate((-0.5, 5.0, 10.5)):
        place(m["wake_pillow_heart"], *at(along, -10.8), y=FLOOR_Y + 5.75, rot=q + (k - 1) * 0.12, tilt=0.12)
    # One heart pillow dropped on the blanket, point toward the camera, so the shape reads from above.
    place(m["wake_pillow_heart"], *at(2.5, 4.6), y=FLOOR_Y + 5.95, rot=-3 * math.pi / 4)
    place(m["wake_nightstand"], *at(-10.0, -11.0), y=FLOOR_Y, rot=q)
    place(m["wake_plant"], *at(30.0, -17.0), y=FLOOR_Y)
    place(m["wake_rug"], *at(30.0, 3.0), y=FLOOR_Y)
    place(m["wake_bookcase"], *at(46.0, -19.0), y=FLOOR_Y, rot=q)
    place(m["wake_box"], *at(22.0, 13.0), y=FLOOR_Y, rot=0.3)
    place(m["wake_box"], *at(26.0, 16.0), y=FLOOR_Y, rot=-0.2)
    place(m["wake_box"], *at(23.5, 14.5), y=FLOOR_Y + 5.8, rot=0.7)
    lamps = [(18.0, -9.5, 3.0), (38.0, 10.5, 5.0), (60.0, -12.0, 4.0)]
    for along, lat, y in lamps:
        place(m["wake_lamp"], *at(along, lat), y=y)

    rng = random.Random(9)
    if look is NIGHT:
        # The starry ceiling, seen as its reflection on the dark floor.
        stars = []
        while len(stars) < 1500:
            a, l = rng.uniform(-30, 95), rng.uniform(-60, 60)
            if math.hypot(a - DOME_AT[0], l - DOME_AT[1]) > DOME_R - 2:
                continue
            if -6 < a < 16 and -15 < l < 11:   # under the bed
                continue
            gx, gz = at(a, l)
            stars.append(g2b(gx, FLOOR_Y + 0.05, gz))
        blobs("pal_star", stars, rng, "#fff1d6", (0.1, 0.26), squash=0.2)
    else:
        clouds = []
        for _ in range(26):
            ca = rng.uniform(70, 220)
            cl = rng.uniform(-70, 70)
            if math.hypot(ca - DOME_AT[0], cl - DOME_AT[1]) < DOME_R + 8:
                continue
            for _k in range(5):
                gx, gz = at(ca + rng.uniform(-8, 8), cl + rng.uniform(-6, 6))
                clouds.append(g2b(gx, -38.0 + rng.uniform(-2, 3), gz))
        blobs("pal_cloud", clouds, rng, "#ffffff", (5.0, 9.0))

    head = g2b(hx, 0.0, hz)
    depth_target = pv.CAM_DIST
    near, far = depth_target + 8.0, depth_target + 40.0
    for mat in bpy.data.materials:
        if mat.name.startswith("pal_frame"):
            heading = g2b(pv.H, 0.0, pv.H).normalized()
            pv.look_material(mat, look, near, far, clip_depth=(tuple(head - heading * 12.0), tuple(heading)))
        elif mat.name.startswith(("pal_screen", "pal_lamp_glow", "pal_star")) or (look is NIGHT and mat.name.startswith("pal_glass")):
            pv.look_material(mat, look, near, far, glow=1.6 if look is NIGHT else 1.2)
        else:
            pv.look_material(mat, look, near, far)
    pv.setup_world(look)
    if look["lamp_power"] > 0:
        for along, lat, y in lamps:
            ld = bpy.data.lights.new("lamp", "POINT")
            ld.energy = look["lamp_power"]
            ld.color = lp.hex_rgba("#ffc98a")[:3]
            ld.shadow_soft_size = 1.5
            ld.use_shadow = False
            lo = bpy.data.objects.new("lamp", ld)
            bpy.context.scene.collection.objects.link(lo)
            lo.location = g2b(*(lambda p: (p[0], y + 1.6, p[1]))(at(along, lat)))
    return g2b(hx, 0.5, hz)


def main():
    os.makedirs(lp.PREVIEWS_DIR, exist_ok=True)
    target = build(NIGHT, 14.0)
    pv.render(os.path.join(lp.PREVIEWS_DIR, "wake_portrait.png"), 1080, 1920, target, 34.0)
    target = build(DAY, 124.0)  # path metres; about 88 m along the view heading, near the glass wall
    pv.render(os.path.join(lp.PREVIEWS_DIR, "wake_landscape.png"), 1920, 1080, target, 36.0)


main()
