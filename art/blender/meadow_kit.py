"""Meadow (Drop 2) style kit: big tree, grass tuft, stone pillar.

Run:  blender -b -P art/blender/meadow_kit.py
Writes art/models/meadow_bigtree.glb, meadow_grass.glb, meadow_pillar.glb.
"""
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

# Default colours for this scene. The game recolours by key; these are only defaults.
PALETTE = {
    "pal_grass_light": "#b4dd8f",  # meadow ground (built by the game / preview)
    "pal_grass_dark": "#7cbf63",   # tufts, moss caps
    "pal_leaf": "#5ea673",         # canopy shadow side
    "pal_leaf_light": "#93cf7c",   # canopy top
    "pal_bark": "#9b7b68",
    "pal_stone": "#f0dccb",
    "pal_stone_dark": "#dcc3b2",
}


def mat(key):
    return lp.palette_material(key, PALETTE[key])


def build_bigtree():
    rng = random.Random(7)
    bm = bmesh.new()
    # 0 bark, 1 leaf, 2 leaf_light
    bands, _, loops = lp.add_prism(
        bm,
        [(0.0, 1.25, 0.06), (0.5, 0.8, 0.06), (2.8, 0.62, 0.05), (5.2, 0.55, 0.05), (6.6, 0.42, 0.0)],
        7, rng, mat_for_band=lambda i: 0, cap_top=True, twist=0.12)

    # Two stubby limbs reaching into the crown.
    for (dx, dy, h) in ((1.0, 0.3, 5.0), (-0.8, -0.6, 5.4)):
        b2, _, l2 = lp.add_prism(bm, [(0, 0.32, 0.0), (2.6, 0.2, 0.0)], 5, rng, mat_for_band=lambda i: 0)
        for ring in l2:
            for v in ring:
                t = v.co.z / 2.6
                v.co += Vector((dx * 2.2 * t, dy * 2.2 * t, h))

    # Broad umbrella crown: one big dome, a ring of lobes, two crowns on top.
    blobs = [((0.0, 0.0, 8.6), 3.4, 0.72)]
    for k in range(6):
        a = k / 6 * 6.283 + 0.4
        r = 3.1 + rng.uniform(-0.3, 0.3)
        blobs.append(((r * __import__("math").cos(a), r * __import__("math").sin(a), 7.4 + rng.uniform(-0.4, 0.4)),
                      2.3 + rng.uniform(-0.2, 0.3), 0.7))
    blobs += [((0.9, 0.6, 10.2), 2.2, 0.75), ((-1.2, -0.5, 9.9), 2.0, 0.75)]
    for c, r, sq in blobs:
        lp.add_blob(bm, c, r, rng, subdiv=2, squash=sq, amount=0.1, mat_index=1)

    bm.normal_update()
    for f in bm.faces:
        if f.material_index == 1 and f.normal.z > 0.5:
            f.material_index = 2
    obj = lp.new_object("meadow_bigtree", bm, [mat("pal_bark"), mat("pal_leaf"), mat("pal_leaf_light")])
    return obj


def build_grass():
    import math
    rng = random.Random(3)
    bm = bmesh.new()
    for k in range(9):
        a = rng.uniform(0, 2 * math.pi)
        d = rng.uniform(0.0, 0.32)
        cx, cy = d * math.cos(a), d * math.sin(a)
        r = 0.09
        rot = rng.uniform(0, 2 * math.pi)
        base = [bm.verts.new((cx + r * math.cos(rot + i * 2.094), cy + r * math.sin(rot + i * 2.094), 0.0))
                for i in range(3)]
        h = rng.uniform(0.45, 0.9)
        lean = rng.uniform(0.1, 0.3)
        tip = bm.verts.new((cx + lean * math.cos(a), cy + lean * math.sin(a), h))
        for i in range(3):
            bm.faces.new((base[i], base[(i + 1) % 3], tip))
    obj = lp.new_object("meadow_grass", bm, [mat("pal_grass_dark")])
    return obj


def build_pillar():
    rng = random.Random(11)
    bm = bmesh.new()
    rings = [(0.0, 2.55, 0.05), (1.0, 2.3, 0.07), (5.0, 2.25, 0.08), (9.0, 2.1, 0.08),
             (13.0, 2.15, 0.08), (17.0, 1.95, 0.08), (21.0, 2.0, 0.07), (23.0, 2.05, 0.04)]
    bands, top, loops = lp.add_prism(bm, rings, 7, rng, mat_for_band=lambda i: i % 2, cap_top=True, twist=0.1)
    # Mossy cap: lift the top face and flare it a little.
    res = bmesh.ops.extrude_face_region(bm, geom=[top])
    new_verts = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    c = sum((v.co for v in new_verts), Vector()) / len(new_verts)
    for v in new_verts:
        v.co = c + (v.co - c) * 1.12 + Vector((0, 0, 0.45))
    bm.normal_update()
    for f in bm.faces:
        if f.calc_center_median().z > 22.9:
            f.material_index = 2
    obj = lp.new_object("meadow_pillar", bm, [mat("pal_stone"), mat("pal_stone_dark"), mat("pal_grass_dark")])
    return obj


def main():
    lp.reset_scene()
    os.makedirs(lp.MODELS_DIR, exist_ok=True)
    for build, limit in ((build_bigtree, 5000), (build_grass, 500), (build_pillar, 5000)):
        obj = build()
        tris = lp.triangulate_and_count(obj)
        mats = [m.name for m in obj.data.materials]
        assert tris <= limit, (obj.name, tris)
        path = os.path.join(lp.MODELS_DIR, obj.name + ".glb")
        lp.export_glb([obj], path)
        dims = tuple(round(d, 2) for d in obj.dimensions)
        print(f"KIT {obj.name}: {tris} tris, materials {mats}, size {dims} -> {path}")


main()
