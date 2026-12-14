"""Preview of the shared pieces on a short zigzag road with the pink line (Eevee, v0 camera).

blender -b -P art/blender/preview_common.py -- <out.png>
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else os.path.join(lp.PREVIEWS_DIR, "common_preview.png")
GLOW = {"pal_crown_gem": 3.0, "pal_shard_core": 14.0, "pal_shard": 1.2, "pal_beam": 2.5, "pal_beam_core": 8.0,
        "pal_beam_ring": 3.0, "pal_hint_glow": 6.0, "pal_spark": 5.0, "pal_line": 0.6}


def g2b(x, y, z):
    return Vector((x, -z, y))


def imp(name, loc, rz=0.0, scale=(1, 1, 1)):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(lp.MODELS_DIR, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in before]
    for r in [o for o in new if o.parent is None or o.parent not in new]:
        r.location = loc
        r.rotation_euler = (r.rotation_euler[0], r.rotation_euler[1], math.radians(rz))
        r.scale = scale
    return new


def main():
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
    except AttributeError:
        pass
    # Zigzag path in game coords (A = +X, B = +Z), road tiles every 1.8 m.
    segs = [(1, 9), (0, 5), (1, 7), (0, 7), (1, 9), (0, 5), (1, 8)]
    x = z = 0.0
    pts = [(x, z)]
    for axis, n in segs:
        for _ in range(n):
            if axis:
                x += 1.8
            else:
                z += 1.8
            pts.append((x, z))
    hidden = range(24, 30)            # tiles left out: hidden road, studs mark the edges
    for i, (px, pz) in enumerate(pts):
        if i in hidden:
            for side in (-1, 1):
                imp("common_road_hint", g2b(px + side * 1.15 * 0.7, 0, pz - side * 1.15 * 0.7))
            continue
        imp("common_road", g2b(px, -0.35, pz))
    # Pink line up to tile 22.
    line_m = lp.palette_material("pal_line", "#ff86b0")
    for (ax, az), (bx, bz) in zip(pts[:22], pts[1:23]):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=g2b((ax + bx) / 2, 0.5, (az + bz) / 2))
        o = bpy.context.active_object
        o.scale = (abs(bx - ax) + 1.0, abs(bz - az) + 1.0, 1.0)
        o.data.materials.append(line_m)
    # Shared pieces along the route.
    cx, cz = pts[10]
    imp("common_crown", g2b(cx, 1.6, cz), 45)
    sx, sz = pts[19]
    imp("common_shard", g2b(sx, 1.2, sz), 20)
    px, pz = pts[36]
    for o in imp("common_pillar", g2b(px, 0.0, pz), 0, (2.2, 2.2, 60.0)):
        o.visible_shadow = False
    for k in range(4):
        tx, tz = pts[30 + k]
        imp("common_road_step", g2b(tx + 3.6, -0.35, tz - 3.6), 0, (0.9, 0.9, 0.4 + 0.45 * k))
    hx, hz = pts[22]
    trail = imp("common_trail", g2b(hx, 0.0, hz))
    for o in trail:
        if o.name.startswith("spark"):
            for k in range(6):
                d = o.copy()
                scene.collection.objects.link(d)
                d.location = Vector((k * 0.5 - 1.2, 0.6 * math.sin(k * 2.1), 0.4 + 0.25 * k))
    for m in bpy.data.materials:
        key = m.name.split(".")[0]
        if key in GLOW and m.use_nodes:
            b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Emission Color"].default_value = b.inputs["Base Color"].default_value
            b.inputs["Emission Strength"].default_value = GLOW[key]
            if key == "pal_beam":
                b.inputs["Alpha"].default_value = 0.35
                try:
                    m.surface_render_method = "BLENDED"
                except (AttributeError, TypeError):
                    pass
    bpy.ops.mesh.primitive_plane_add(size=400, location=(30, -20, -0.36))
    bpy.context.active_object.data.materials.append(lp.palette_material("pal_ground_preview", "#2b2f45"))
    w = bpy.data.worlds.new("w")
    scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lp.hex_rgba("#1c2036")
    bg.inputs["Strength"].default_value = 1.0
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 3.0
    sun.color = lp.hex_rgba("#fff1dc")[:3]
    so = bpy.data.objects.new("sun", sun)
    scene.collection.objects.link(so)
    so.rotation_euler = (math.radians(50), 0, math.radians(-150))
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.ortho_scale = 40
    cam = bpy.data.objects.new("cam", cd)
    scene.collection.objects.link(cam)
    mx, mz = pts[22]
    target = g2b(mx, 0, mz)
    H = math.sqrt(0.5)
    pitch = math.radians(40)
    fwd = g2b(math.cos(pitch) * H, -math.sin(pitch), math.cos(pitch) * H)
    cam.location = target - fwd * 120
    cam.rotation_euler = fwd.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    scene.view_settings.view_transform = "AgX"
    scene.render.resolution_x, scene.render.resolution_y = 1600, 1000
    scene.render.filepath = OUT
    bpy.ops.render.render(write_still=True)
    print("PREVIEW", OUT)


main()
