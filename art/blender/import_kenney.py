"""Bring picked Kenney (CC0) models into our rules: game scale, palette materials, origin at bottom centre.

Run:  blender -b -P art/blender/import_kenney.py -- <kenney_root>
<kenney_root> holds the unzipped kits (downloaded from kenney.nl, CC0), e.g. furniture/ and nature/.
The kits are not in the repo; every model used is listed in art/CREDITS.md.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

ROOT = sys.argv[sys.argv.index("--") + 1]

# Kenney furniture: 1 unit ~ 1.875 real metres; the wake room is 11x real -> x20.6.
FURN = 20.6

PALETTE = {
    "pal_wood_light": "#e9d2b8",
    "pal_wood_dark": "#c9a88a",
    "pal_brass": "#e2bd78",
    "pal_plant": "#8fc79a",
    "pal_pot": "#f2b8a0",
    "pal_rug": "#fbe1ea",
    "pal_rug_dark": "#f4bfd0",
    "pal_box": "#ecd2b0",
}

# out name: (kit, source model, scale, {kenney material: palette key})
PICKS = {
    "wake_nightstand": ("furniture", "cabinetBedDrawerTable", FURN,
                        {"_defaultMat": "pal_wood_dark", "metal": "pal_brass", "wood": "pal_wood_light"}),
    "wake_plant": ("furniture", "pottedPlant", FURN,
                   {"plant": "pal_plant", "wood": "pal_pot", "woodDark": "pal_wood_dark"}),
    "wake_rug": ("furniture", "rugRound", FURN, {"carpet": "pal_rug", "carpetDarker": "pal_rug_dark"}),
    "wake_bookcase": ("furniture", "bookcaseOpen", FURN, {"wood": "pal_wood_light"}),
    "wake_box": ("furniture", "cardboardBoxClosed", FURN, None),
}


def find_glb(kit, name):
    for dp, _, fs in os.walk(os.path.join(ROOT, kit)):
        if name + ".glb" in fs:
            return os.path.join(dp, name + ".glb")
    raise FileNotFoundError(name)


def bring(out_name, kit, src, scale, mapping):
    lp.reset_scene()
    bpy.ops.import_scene.gltf(filepath=find_glb(kit, src))
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    for o in list(bpy.data.objects):
        if o is not obj:
            bpy.data.objects.remove(o)
    obj.parent = None
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # Palette materials: one slot per palette key.
    keys = []
    for m in obj.data.materials:
        base = re.sub(r"\.\d+$", "", m.name if m else "_defaultMat")
        keys.append((mapping or {}).get(base, mapping and next(iter(mapping.values())) or "pal_box"))
    uniq = list(dict.fromkeys(keys))
    remap = [uniq.index(k) for k in keys]
    for p in obj.data.polygons:
        p.material_index = remap[p.material_index]
        p.use_smooth = False
    obj.data.materials.clear()
    for k in uniq:
        obj.data.materials.append(lp.palette_material(k, PALETTE[k]))
    # Scale to game metres, origin at bottom centre.
    me = obj.data
    pts = [v.co for v in me.vertices]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    c = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    for v in me.vertices:
        v.co = (v.co - c) * scale
    me.update()
    obj.name = out_name
    obj.location = (0, 0, 0)
    tris = lp.triangulate_and_count(obj)
    assert len(uniq) <= 4 and tris <= 5000, (out_name, len(uniq), tris)
    lp.export_glb([obj], os.path.join(lp.MODELS_DIR, out_name + ".glb"))
    print(f"KENNEY {out_name} <- {kit}/{src}: {tris} tris, {uniq}, size {tuple(round(d, 1) for d in obj.dimensions)}")


for name, (kit, src, scale, mapping) in PICKS.items():
    bring(name, kit, src, scale, mapping)
