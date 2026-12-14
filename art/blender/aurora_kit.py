"""Chorus 1, part 2: the aurora snowfield (bars 29-32). Real-time kit, low poly, flat shaded.

Run:  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P art/blender/aurora_kit.py
Writes art/models/aurora_spire.glb, aurora_land.glb and art/previews/aurora_kit.png.

- aurora_spire: a slender ice pillar (hexagonal, faceted crystal top) on a little snow drift.
  Origin at the bottom centre, 1.2 m across, 7 m tall. The game lights it one by one on the
  snare roll with a shader that reads the vertex height (0 at the base, 7 at the tip).
- aurora_land: the snowfield far below the floating steps and a ring of low mountains.
  Origin at the centre of the field at the field's height (z = 0). The field is 1000 m across;
  the mountain ring sits 330-470 m out, peaks 40-130 m. The game puts it ~34 m below the road,
  so from the low side camera the land is only a thin strip under a sky that fills 2/3 of the frame.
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
    "pal_mountain": "#3a4c6e",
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
    lp.add_blob(bm, (0, 0, 0.0), 1.1, rng, subdiv=1, squash=0.28, amount=0.15, mat_index=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return lp.new_object("aurora_spire", bm, [mat("pal_spire_glow"), mat("pal_snow")])


def land(rng):
    bm = bmesh.new()
    # snowfield: polar grid so the far edge is a circle (no corners in view)
    nr, na = 9, 40
    radii = [0, 40, 90, 150, 220, 300, 380, 460, 520]
    grid = []
    for i, R in enumerate(radii):
        row = []
        for k in range(na if i else 1):
            a = k / na * math.tau
            h = 0 if i == 0 else rng.uniform(-2.5, 2.5) * min(1, R / 120) + (R > 330) * (R - 330) * 0.06
            row.append(bm.verts.new((math.cos(a) * R, math.sin(a) * R, h)))
        grid.append(row)
    for k in range(na):
        j = (k + 1) % na
        bm.faces.new((grid[0][0], grid[1][k], grid[1][j])).material_index = 0
    for i in range(1, nr - 1):
        for k in range(na):
            j = (k + 1) % na
            f = bm.faces.new((grid[i][k], grid[i + 1][k], grid[i + 1][j], grid[i][j]))
            f.material_index = 1 if rng.random() < 0.3 else 0
    # mountain ring: ridged peaks
    n = 64
    for k in range(n):
        a = k / n * math.tau + rng.uniform(-0.03, 0.03)
        R = rng.uniform(360, 450)
        w = rng.uniform(40, 75)
        h = rng.uniform(40, 130) * (1 if rng.random() < 0.75 else 0.5)
        c = Vector((math.cos(a) * R, math.sin(a) * R, 0))
        t = Vector((-math.sin(a), math.cos(a), 0))
        rdir = Vector((math.cos(a), math.sin(a), 0))
        base = [c - t * w, c - rdir * w * 0.5, c + t * w, c + rdir * w * 0.7]
        bv = [bm.verts.new(p + Vector((0, 0, -2))) for p in base]
        mid = [bm.verts.new(c + (p - c) * 0.45 + Vector((0, 0, h * rng.uniform(0.45, 0.6)))) for p in base]
        top = bm.verts.new(c + t * rng.uniform(-w, w) * 0.15 + Vector((0, 0, h)))
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((bv[i], bv[j], mid[j], mid[i])).material_index = 2
            bm.faces.new((mid[i], mid[j], top)).material_index = 0 if i % 2 else 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return lp.new_object("aurora_land", bm, [mat("pal_snow"), mat("pal_snow_shade"), mat("pal_mountain")])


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
    cam.location = (0, -60, 34)
    d = Vector((0, 400, 40)) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    lp.reset_scene()
    rng = random.Random(29)
    out = {}
    objs = {}
    for name, fn in (("aurora_spire", spire), ("aurora_land", land)):
        o = fn(rng)
        objs[name] = o
        path = os.path.join(lp.MODELS_DIR, name + ".glb")
        lp.export_glb([o], path)
        out[name] = (lp.triangulate_and_count(o), os.path.getsize(path))
    o = objs["aurora_spire"]
    o.location = (0, -20, 30)
    o.scale = (3, 3, 3)
    os.makedirs(lp.PREVIEWS_DIR, exist_ok=True)
    try:
        preview(os.path.join(lp.PREVIEWS_DIR, "aurora_kit.png"))
    except Exception as e:
        print("preview failed:", e)
    for k, (tris, size) in out.items():
        print(f"{k}: {tris} tris, {size} bytes")


main()
