"""Preview of the intro real-time models together (Eevee): a night and a morning render.

blender -b -P art/blender/preview_wake2.py -- <out_dir>
Writes <out_dir>/wake2_night.png and wake2_morning.png.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else lp.PREVIEWS_DIR

LAYOUT = [  # name, location, rotation z (deg), scale
    ("wake_bed", (-30, 26, 0), 0, 1.0),
    ("wake_pillow_heart", (-33, 33, 0), 0, 1.0),
    ("wake_pillow_heart", (-27, 34, 15), 0, 1.0),
    ("wake_tablet", (-30, 22, 10), 0, 1.0),
    ("wake_rug", (2, 4, 0), 0, 2.2),
    ("wake_sofa", (2, 22, 0), 0, 1.0),
    ("wake_drawers", (24, 24, 0), 0, 1.0),
    ("wake_bookcase", (36, 22, 0), 0, 1.0),
    ("wake_nightstand", (-15, 30, 0), 0, 1.0),
    ("wake_flowerpot", (-8, -2, 0), 0, 1.0),
    ("wake_flowerpot", (-3, -6, 0), 40, 1.0),
    ("wake_flowerpot", (10, -4, 0), 120, 1.0),
    ("wake_plant", (18, 4, 0), 0, 1.0),
    ("wake_box", (30, 6, 0), 20, 1.0),
    ("wake_step", (22, -12, 0), 0, 1.0),
    ("wake_step", (25.4, -12, 0.9), 0, 1.0),
    ("wake_step", (28.8, -12, 1.8), 0, 1.0),
    ("wake_step", (32.2, -12, 2.7), 0, 1.0),
    ("wake_pendant", (-12, 8, 14), 0, 1.0),
    ("wake_pendant", (12, 12, 16), 0, 1.0),
]
STARS = [(-22 + 4.5 * k, 44, 18 + 3 * math.sin(k * 1.7)) for k in range(10)]
GLOW = {"pal_lamp_glow": 25.0, "pal_glowstar": 6.0, "pal_screen": 4.0, "pal_pendant_glass": 1.2}


def place(name, loc, rz, s, z=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(lp.MODELS_DIR, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in before]
    roots = [o for o in new if o.parent is None or o.parent not in new]
    for r in roots:
        r.location = Vector((loc[0], loc[1], loc[2] if len(loc) > 2 else 0.0))
        r.rotation_euler = (r.rotation_euler[0], r.rotation_euler[1], math.radians(rz))
        r.scale = (s, s, s)
    return new


def main():
    night = os.environ.get("MODE", "night") == "night"
    lp.reset_scene()
    scene = bpy.context.scene
    for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            scene.render.engine = eng
            break
        except TypeError:
            continue
    try:
        scene.eevee.taa_render_samples = 64
        scene.eevee.use_raytracing = True
    except AttributeError:
        pass
    for name, loc, rz, s in LAYOUT:
        place(name, loc, rz, s)
    for x, y, z in STARS:
        for o in place("wake_glowstar", (x, y, z), 0, 2.2):
            o.rotation_euler = (math.radians(-60), 0, 0)
    # Floor of planks (two tones) and a back wall of glass tint.
    bpy.ops.mesh.primitive_plane_add(size=160, location=(0, 10, 0))
    floor = bpy.context.active_object
    fm = lp.palette_material("pal_floor_preview", "#2a2438" if night else "#e6e2da")
    floor.data.materials.append(fm)
    for m in bpy.data.materials:
        key = m.name.split(".")[0]
        if night and key in GLOW and m.use_nodes:
            b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Emission Color"].default_value = b.inputs["Base Color"].default_value
            b.inputs["Emission Strength"].default_value = GLOW[key]
    w = bpy.data.worlds.new("w")
    scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lp.hex_rgba("#151230" if night else "#dcecf2")
    bg.inputs["Strength"].default_value = 0.35 if night else 1.0
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 0.25 if night else 4.0
    sun.color = lp.hex_rgba("#8c9cff" if night else "#f4fbff")[:3]
    so = bpy.data.objects.new("sun", sun)
    scene.collection.objects.link(so)
    so.rotation_euler = (math.radians(50), 0, math.radians(-35))
    if night:
        for x, y, z in ((-12, 8, 15.5), (12, 12, 17.5)):
            ld = bpy.data.lights.new("bulb", "POINT")
            ld.energy = 60000
            ld.color = lp.hex_rgba("#ffb860")[:3]
            lo = bpy.data.objects.new("bulb", ld)
            lo.location = (x, y, z)
            scene.collection.objects.link(lo)
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.ortho_scale = 92
    cam = bpy.data.objects.new("cam", cd)
    scene.collection.objects.link(cam)
    target = Vector((2, 12, 4))
    d = Vector((0.55, 1.0, -0.85)).normalized()
    cam.location = target - d * 120
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    scene.view_settings.view_transform = "AgX"
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    os.makedirs(OUT, exist_ok=True)
    scene.render.filepath = os.path.join(OUT, "wake2_night.png" if night else "wake2_morning.png")
    bpy.ops.render.render(write_still=True)
    print("PREVIEW", scene.render.filepath)


main()
