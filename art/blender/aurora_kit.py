"""Chorus 1, part 2: the aurora snowfield (bars 29-32). Real-time kit, low poly, flat shaded.

Run:  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P art/blender/aurora_kit.py
Writes art/models/aurora_spire.glb, aurora_block.glb and art/previews/aurora_kit.png.

- aurora_spire: a slender ice pillar (hexagonal, faceted crystal top) on a little snow drift.
  Origin at the bottom centre, 1.2 m across, 7 m tall. The game lights it one by one on the
  snare roll with a shader that reads the vertex height (0 at the base, 7 at the tip).
- aurora_block: the terrain module. A 1 m bevelled block (origin bottom centre); the game lines the
  corridor along the road with it, at different heights, and cuts the road in as a trench
  (docs/handoff.md "建模范围": only the on-camera corridor is modelled, no far landscape).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

PAL = {
    "pal_spire_glow": "#a9e6f2",
    "pal_snow": "#dfe8f4",
    "pal_snow_shade": "#9fb0cc",
}


def mat(k):
    return lp.palette_material(k, PAL[k])


def spire(rng):
    bm = bmesh.new()
    H, r = 7.0, 0.6
    rings = [(0.0, r, 0.0), (2.5, r * 0.95, 0.06), (5.2, r * 0.84, 0.06)]
    _, _, loops = lp.add_prism(bm, rings, 6, rng, mat_for_band=lambda i: 0, cap_top=False)
    top = loops[-1]
    tip = bm.verts.new((rng.uniform(-0.08, 0.08), rng.uniform(-0.08, 0.08), H))
    for k in range(6):
        bm.faces.new((top[k], top[(k + 1) % 6], tip)).material_index = 0
    # two small side crystals near the base
    for a in (0.6, 3.6):
        b = Vector((math.cos(a) * 0.55, math.sin(a) * 0.55, 0.1))
        ax = Vector((math.cos(a) * 0.5, math.sin(a) * 0.5, 1)).normalized()
        u = ax.cross(Vector((0, 0, 1))).normalized()
        v = ax.cross(u).normalized()
        ring = [bm.verts.new(b + (u * math.cos(k / 6 * math.tau) + v * math.sin(k / 6 * math.tau)) * 0.22) for k in range(6)]
        t = bm.verts.new(b + ax * 1.9)
        for k in range(6):
            bm.faces.new((ring[k], ring[(k + 1) % 6], t)).material_index = 0
    # snow drift at the base
    lp.add_blob(bm, (0, 0, 0.3), 1.1, rng, subdiv=1, squash=0.28, amount=0.15, mat_index=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return lp.new_object("aurora_spire", bm, [mat("pal_spire_glow"), mat("pal_snow")])


def block(rng):
    """Terrain module: a unit block (1 x 1 x 1 m, origin at the bottom centre) with a bevelled top edge.
    The game scales it per instance (2.4 m cells, different heights) and lines the corridor with it;
    the top face is snow, the sides are shaded snow (in the cave the same block gets rock colours)."""
    bm = bmesh.new()
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res["verts"]:
        v.co.z += 0.5
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if all(v.co.z > 0.99 for v in e.verts)], offset=0.06, segments=1, affect="EDGES")
    for f in bm.faces:
        f.material_index = 0 if f.calc_center_median().z > 0.97 and f.normal.z > 0.5 else 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return lp.new_object("aurora_block", bm, [mat("pal_snow"), mat("pal_snow_shade")])


def preview(path):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720
    try:
        sc.render.engine = "BLENDER_WORKBENCH"
    except TypeError:
        pass
    sh = sc.display.shading
    sh.light = "STUDIO"
    sh.color_type = "MATERIAL"
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 24
    cam.location = (14, -30, 22)
    d = Vector((0, 0, 4)) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    lp.reset_scene()
    rng = random.Random(29)
    out = {}
    objs = {}
    for name, fn in (("aurora_spire", spire), ("aurora_block", block)):
        o = fn(rng)
        objs[name] = o
        path = os.path.join(lp.MODELS_DIR, name + ".glb")
        lp.export_glb([o], path)
        out[name] = (lp.triangulate_and_count(o), os.path.getsize(path))
    b = objs["aurora_block"]
    b.location = (5, 0, 0)
    b.scale = (2.4, 2.4, 3)
    os.makedirs(lp.PREVIEWS_DIR, exist_ok=True)
    try:
        preview(os.path.join(lp.PREVIEWS_DIR, "aurora_kit.png"))
    except Exception as e:
        print("preview failed:", e)
    for k, (tris, size) in out.items():
        print(f"{k}: {tris} tris, {size} bytes")


main()
