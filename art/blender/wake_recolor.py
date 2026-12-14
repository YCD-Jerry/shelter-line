"""Recolour the existing intro models to the film style card (2026-12-14): night deep purple-blue,
morning cool cyan-white, pink only on the bed. Geometry is untouched: each .glb is imported, its
palette materials get the new default colours, and it is exported again under the same name.

Run:  blender -b -P art/blender/wake_recolor.py
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import lowpoly as lp  # noqa: E402

NEW = {
    "pal_frame": "#eef3f5",        # dome struts: cool white, not pinkish
    "pal_iron": "#3a3448",         # darker iron, like the film's bed frame
    "pal_brass": "#c9a36a",
    "pal_sheet": "#f4f4f2",
    "pal_lamp_glow": "#ffb860",    # amber
    "pal_glass": "#d9ecf7",
    "pal_wood_light": "#d8c3a8",
    "pal_wood_dark": "#8a6a52",
    "pal_plant": "#5f9a5a",
    "pal_pot": "#b97f62",
    "pal_rug": "#dfe3e6",          # was pink
    "pal_rug_dark": "#c4ccd4",     # was pink
    "pal_box": "#e2d2bc",
    # kept: pal_bed_pink, pal_heart (pink stays on the bed), pal_tablet, pal_screen
}

FILES = ["wake_dome", "wake_bed", "wake_pillow_heart", "wake_tablet", "wake_lamp", "wake_bookcase",
         "wake_box", "wake_nightstand", "wake_plant", "wake_rug"]


def main():
    for name in FILES:
        path = os.path.join(lp.MODELS_DIR, name + ".glb")
        lp.reset_scene()
        before = os.path.getsize(path)
        bpy.ops.import_scene.gltf(filepath=path)
        changed = []
        for m in bpy.data.materials:
            key = m.name.split(".")[0]
            if key in NEW:
                bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
                bsdf.inputs["Base Color"].default_value = lp.hex_rgba(NEW[key])
                m.diffuse_color = lp.hex_rgba(NEW[key])
                changed.append(key)
        objs = [o for o in bpy.context.scene.objects]
        meshes = [o for o in objs if o.type == "MESH"]
        tris = sum(lp.triangulate_and_count(o) for o in meshes)
        lp.export_glb(objs, path)
        print(f"RECOLOR {name}: {tris} tris, {before} -> {os.path.getsize(path)} bytes, "
              f"materials {sorted({m.name for o in meshes for m in o.data.materials})}, changed {sorted(set(changed))}")


main()
