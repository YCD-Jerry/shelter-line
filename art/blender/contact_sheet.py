"""Render a labelled contact sheet of third-party .glb models, to pick from.

Run:  blender -b -P art/blender/contact_sheet.py -- <out.png> <model.glb> [<model.glb> ...]
Prints one line per model: name, triangles, materials, textures, size in metres.
Nothing here is exported; picked models go through the import script later.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:]
out_png, paths = argv[0], argv[1:]

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
cols = 6
cell = 1.0
for i, p in enumerate(paths):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=p)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    if not meshes:
        continue
    tris = sum(sum(len(poly.vertices) - 2 for poly in o.data.polygons) for o in meshes)
    mats = sorted({m.name for o in meshes for m in o.data.materials if m})
    texs = sorted({n.image.name for o in meshes for m in o.data.materials if m and m.use_nodes
                   for n in m.node_tree.nodes if n.type == "TEX_IMAGE" and n.image})
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    size = hi - lo
    name = os.path.splitext(os.path.basename(p))[0]
    print(f"SHEET {name}: {tris} tris, mats {mats}, textures {texs}, size {tuple(round(s, 2) for s in size)}")
    # Normalise into a cell so every model reads at the same size.
    k = 0.8 * cell / max(size.x, size.y, size.z, 1e-6)
    root = bpy.data.objects.new(name + "_root", None)
    scene.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
    root.scale = (k, k, k)
    cx, cy = (i % cols) * cell * 1.25, -(i // cols) * cell * 1.5
    root.location = (cx - (lo.x + hi.x) / 2 * k, cy - (lo.y + hi.y) / 2 * k, -lo.z * k)
    txt = bpy.data.curves.new(name + "_label", "FONT")
    txt.body = name
    txt.size = 0.11
    txt.align_x = "CENTER"
    t = bpy.data.objects.new(name + "_label", txt)
    scene.collection.objects.link(t)
    t.location = (cx, cy - 0.62, 0)

rows = math.ceil(len(paths) / cols)
cam_data = bpy.data.cameras.new("cam")
cam_data.type = "ORTHO"
w = cols * cell * 1.25
h = rows * cell * 1.5
cam_data.ortho_scale = max(w, h * 16 / 9) * 1.02
cam = bpy.data.objects.new("cam", cam_data)
scene.collection.objects.link(cam)
center = Vector(((cols - 1) * cell * 1.25 / 2, -(rows - 1) * cell * 1.5 / 2 - 0.2, 0.3))
d = Vector((0.0, 1.0, -0.75)).normalized()
cam.location = center - d * 30
cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
scene.camera = cam
scene.render.engine = "BLENDER_WORKBENCH"
scene.display.shading.light = "STUDIO"
scene.display.shading.color_type = "MATERIAL"
scene.display.shading.background_type = "VIEWPORT"
scene.display.shading.background_color = (0.93, 0.94, 0.96)
scene.render.resolution_x = 1920
scene.render.resolution_y = 1080
scene.render.filepath = out_png
bpy.ops.render.render(write_still=True)
print("SHEET_PNG", out_png)
