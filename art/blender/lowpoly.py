"""Shared helpers for the Shelter line art scripts (Blender 5.2, run headless).

Conventions (see docs/handoff.md):
- 1 unit = 1 m. Blender is Z-up; the glTF exporter writes Y-up.
  Game axes: +X = Blender +X, game +Y = Blender +Z, game +Z = Blender -Y.
- Model origin at the bottom centre; the model's front faces Blender -Y.
- Solid colours only; material names are palette keys (pal_*).
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Vector

ART_DIR = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MODELS_DIR = os.path.join(ART_DIR, "models")
PREVIEWS_DIR = os.path.join(ART_DIR, "previews")


def hex_rgba(h):
    """'#rrggbb' (sRGB) -> linear RGBA tuple for Blender node colours."""
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def palette_material(key, hex_color):
    """A plain Principled material named after its palette key (exports cleanly to glTF)."""
    mat = bpy.data.materials.get(key)
    if mat is None:
        mat = bpy.data.materials.new(key)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = hex_rgba(hex_color)
    bsdf.inputs["Roughness"].default_value = 1.0
    bsdf.inputs["Metallic"].default_value = 0.0
    mat.diffuse_color = hex_rgba(hex_color)
    return mat


def new_object(name, bm, materials):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in materials:
        me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = False
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def jitter(verts, rng, amount, z_amount=None):
    za = amount if z_amount is None else z_amount
    for v in verts:
        v.co.x += rng.uniform(-amount, amount)
        v.co.y += rng.uniform(-amount, amount)
        v.co.z += rng.uniform(-za, za)


def add_prism(bm, rings, sides, rng, mat_for_band=None, cap_top=True, cap_bottom=False, twist=0.0):
    """Stack of jittered polygon rings: rings = [(z, radius, jitter), ...].

    Returns (faces_by_band, top_face). mat_for_band(i) -> material index for band i.
    """
    loops = []
    for i, (z, r, j) in enumerate(rings):
        ring = []
        off = twist * i
        for s in range(sides):
            a = 2 * math.pi * s / sides + off
            rr = r * (1 + rng.uniform(-j, j))
            ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a), z + rng.uniform(-j, j) * r * 0.3)))
        loops.append(ring)
    bands = []
    for i in range(len(loops) - 1):
        a, b = loops[i], loops[i + 1]
        band = []
        for s in range(sides):
            f = bm.faces.new((a[s], a[(s + 1) % sides], b[(s + 1) % sides], b[s]))
            if mat_for_band:
                f.material_index = mat_for_band(i)
            band.append(f)
        bands.append(band)
    top = bm.faces.new(loops[-1]) if cap_top else None
    if cap_bottom:
        bm.faces.new(list(reversed(loops[0])))
    return bands, top, loops


def add_blob(bm, center, radius, rng, subdiv=1, squash=1.0, amount=0.12, mat_index=0):
    """Low-poly icosphere blob, vertices pushed around for a hand-cut look."""
    res = bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    verts = res["verts"]
    cx, cy, cz = center
    for v in verts:
        v.co.z *= squash
        k = 1 + rng.uniform(-amount, amount)
        v.co *= k
        v.co += Vector((cx, cy, cz))
    faces = {f for v in verts for f in v.link_faces}
    for f in faces:
        f.material_index = mat_index
    return verts, faces


def triangulate_and_count(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    n = len(bm.faces)
    bm.free()
    return n


def export_glb(objs, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=True,
        export_normals=True,
        export_materials="EXPORT",
    )
