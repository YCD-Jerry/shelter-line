"""Level-wide shared pieces (all sections), same shape language as the intro wake_* models.

Run:  blender -b -P art/blender/common_kit.py
Writes art/models/common_crown.glb, common_shard.glb, common_pillar.glb, common_road.glb,
common_road_step.glb, common_road_hint.glb, common_trail.glb.

Scale: the line is a 1 x 1 m block, the road is 2 m wide with its top at y = 0 and 0.35 m thick.
Rules (art/style-bible.md): flat shading, small bevels (about 5 % of the smallest side, 1-2
segments), solid palette materials named pal_*, origin at the bottom centre, front toward -Y,
<= 500 triangles each. Everything the game animates is its own named node:
- common_crown: crown (pal_crown) + child "gems" (pal_crown_gem, glows when collected).
- common_shard: "shell" (pal_shard) + child "core" (pal_shard_core, glows); spin about +Z (game Y).
- common_pillar: unit-height beam (1 m, radius 1): "beam" (pal_beam), child "core" (pal_beam_core)
  and child "ring" (pal_beam_ring, flat ground ring). Scale Y to any height; drop and flash in code.
- common_road: one straight road tile, 1.8 m long (a sixteenth at v0) x 2 m, 0.35 m thick.
- common_road_step: a step block, 2 x 2 m, 1 m tall (scale Y for the rise), planked top edge.
- common_road_hint: an edge stud for hidden roads, with a child "tip" (pal_hint_glow).
- common_trail: three small particle shapes as separate nodes: "spark", "chip", "ring".
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402
from wake_kit import box, cyl  # noqa: E402

PALETTE = {
    "pal_crown": "#e8c060",        # warm gold
    "pal_crown_gem": "#ff86b0",    # the line's pink: the crown belongs to the player
    "pal_shard": "#d6ecff",        # pale ice-blue crystal
    "pal_shard_core": "#ffe2b0",   # warm memory light inside (glows)
    "pal_beam": "#e8f6ff",         # light pillar body (game: additive / emissive)
    "pal_beam_core": "#ffffff",
    "pal_beam_ring": "#bfe8ff",
    "pal_road": "#f4f4f2",         # road top (sections recolour)
    "pal_road_side": "#c9ccd2",    # road sides, a step darker so the edge reads
    "pal_hint": "#d8d4cc",         # hidden-road edge stud
    "pal_hint_glow": "#fff2d6",
    "pal_spark": "#ffffff",
}


def mat(key):
    return lp.palette_material(key, PALETTE[key])


def bevel_all(bm, offset, segments=1, verts=None):
    edges = list(bm.edges) if verts is None else list({e for v in verts for e in v.link_edges})
    bmesh.ops.bevel(bm, geom=edges, offset=offset, segments=segments, affect="EDGES", profile=0.5)


def lathe(bm, profile, sides, mi=0, cap_bottom=False, cap_top=False, phase=0.0):
    rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / sides + phase),
                                    r * math.sin(2 * math.pi * i / sides + phase), z)) for i in range(sides)])
    for a, b in zip(rings, rings[1:]):
        for i in range(sides):
            bm.faces.new((a[i], a[(i + 1) % sides], b[(i + 1) % sides], b[i])).material_index = mi
    if cap_bottom:
        bm.faces.new(list(reversed(rings[0]))).material_index = mi
    if cap_top:
        bm.faces.new(rings[-1]).material_index = mi
    return rings


def child(name, bm, key, parent):
    o = lp.new_object(name, bm, [mat(key)])
    o.parent = parent
    return o


# ---------------------------------------------------------------------------------------------
def build_crown():
    """Five-point crown, 1.6 m across, 1.1 m tall: a band with points and a ball on each tip."""
    bm = bmesh.new()
    n, R, band_h, tip_h = 10, 1.0, 0.5, 1.25
    inner = 0.86
    outer_lo, outer_hi, inner_lo, inner_hi = [], [], [], []
    for i in range(n):
        a = 2 * math.pi * i / n + math.pi / 2
        hi = tip_h if i % 2 == 0 else band_h + 0.12
        c, s = math.cos(a), math.sin(a)
        outer_lo.append(bm.verts.new((R * c, R * s, 0.0)))
        outer_hi.append(bm.verts.new((R * 1.08 * c, R * 1.08 * s, hi)))
        inner_lo.append(bm.verts.new((R * inner * c, R * inner * s, 0.0)))
        inner_hi.append(bm.verts.new((R * inner * 1.08 * c, R * inner * 1.08 * s, hi - 0.04)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((outer_lo[i], outer_lo[j], outer_hi[j], outer_hi[i]))
        bm.faces.new((inner_lo[j], inner_lo[i], inner_hi[i], inner_hi[j]))
        bm.faces.new((outer_hi[i], outer_hi[j], inner_hi[j], inner_hi[i]))
        bm.faces.new((outer_lo[j], outer_lo[i], inner_lo[i], inner_lo[j]))
    # A raised rim band around the bottom.
    lathe(bm, [(R * 1.02, 0.0), (R * 1.1, 0.04), (R * 1.1, 0.16), (R * 1.02, 0.2)], 20)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    crown = lp.new_object("common_crown", bm, [mat("pal_crown")])
    gb = bmesh.new()
    for i in range(0, n, 2):
        a = 2 * math.pi * i / n + math.pi / 2
        res = bmesh.ops.create_icosphere(gb, subdivisions=1, radius=0.11)
        for v in res["verts"]:
            v.co += Vector((R * 1.08 * math.cos(a), R * 1.08 * math.sin(a), tip_h + 0.08))
    # Three gems on the front of the band.
    for a in (-0.42, 0.0, 0.42):
        res = bmesh.ops.create_icosphere(gb, subdivisions=1, radius=0.09 if a else 0.12)
        for v in res["verts"]:
            v.co.y *= 0.5
            v.co += Vector((R * 1.1 * math.sin(a), -R * 1.1 * math.cos(a), 0.28))
    child("gems", gb, "pal_crown_gem", crown)
    return crown


def build_shard():
    """Memory shard: a long hexagonal bipyramid crystal (0.9 m wide, 1.7 m tall), a small inner core."""
    bm = bmesh.new()
    sides, R = 6, 0.55
    prof = [(0.001, 0.0), (R * 0.85, 0.55), (R, 0.95), (R * 0.85, 1.3), (0.001, 2.1)]
    rings = lathe(bm, prof, sides, phase=math.pi / 6)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.01)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    shell = lp.new_object("shell", bm, [mat("pal_shard")])
    cb = bmesh.new()
    res = bmesh.ops.create_icosphere(cb, subdivisions=1, radius=0.2)
    for v in res["verts"]:
        v.co.z = v.co.z * 1.8 + 0.98
    child("core", cb, "pal_shard_core", shell)
    shell.name = "common_shard"
    return shell


def build_pillar():
    """Unit light pillar: open cylinder 1 m tall, radius 1; thinner core; flat ring on the ground."""
    bm = bmesh.new()
    lathe(bm, [(1.0, 0.0), (1.0, 1.0)], 16)
    beam = lp.new_object("common_pillar", bm, [mat("pal_beam")])
    cb = bmesh.new()
    lathe(cb, [(0.45, 0.0), (0.45, 1.0)], 12)
    child("core", cb, "pal_beam_core", beam)
    rb = bmesh.new()
    rings = lathe(rb, [(1.15, 0.02), (1.9, 0.02)], 24)
    child("ring", rb, "pal_beam_ring", beam)
    return beam


def build_road():
    """Straight road tile, 1.8 m long (along +X) x 2 m wide x 0.35 m; top bevel so the edge catches light."""
    bm = bmesh.new()
    box(bm, -0.9, 0.9, -1.0, 1.0, 0.0, 0.35, 1)
    top_edges = [e for e in bm.edges if all(abs(v.co.z - 0.35) < 1e-4 for v in e.verts)
                 and all(abs(abs(v.co.y) - 1.0) < 1e-4 for v in e.verts)]
    bmesh.ops.bevel(bm, geom=top_edges, offset=0.06, segments=2, affect="EDGES", profile=0.5)
    for f in bm.faces:
        f.material_index = 0 if f.normal.z > 0.5 else 1
    return lp.new_object("common_road", bm, [mat("pal_road"), mat("pal_road_side")])


def build_road_step():
    """Step block 2 x 2 m, 1 m tall (game scales Y for the rise), a 4 cm lip on the top edge."""
    bm = bmesh.new()
    box(bm, -1.0, 1.0, -1.0, 1.0, 0.0, 0.92, 1)
    box(bm, -1.04, 1.04, -1.04, 1.04, 0.92, 1.0, 0)
    bevel_all(bm, 0.035, 1)
    for f in bm.faces:
        if f.normal.z > 0.5 and f.calc_center_median().z > 0.95:
            f.material_index = 0
    return lp.new_object("common_road_step", bm, [mat("pal_road"), mat("pal_road_side")])


def build_road_hint():
    """Edge stud for a hidden road: a squat octagonal post 0.36 m wide, 0.5 m tall, glowing cap."""
    bm = bmesh.new()
    lathe(bm, [(0.18, 0.0), (0.18, 0.34), (0.15, 0.4)], 8, cap_bottom=True, phase=math.pi / 8)
    stud = lp.new_object("common_road_hint", bm, [mat("pal_hint")])
    tb = bmesh.new()
    lathe(tb, [(0.15, 0.4), (0.12, 0.47), (0.0, 0.5)], 8, phase=math.pi / 8)
    bmesh.ops.remove_doubles(tb, verts=tb.verts, dist=0.005)
    child("tip", tb, "pal_hint_glow", stud)
    return stud


def build_trail():
    """Particle shapes: 'spark' (small octahedron), 'chip' (flat square), 'ring' (landing ring)."""
    root = bpy.data.objects.new("common_trail", None)
    bpy.context.scene.collection.objects.link(root)
    sb = bmesh.new()
    r, h = 0.12, 0.18
    eq = [sb.verts.new((r * math.cos(k * math.pi / 2), r * math.sin(k * math.pi / 2), h)) for k in range(4)]
    top, bot = sb.verts.new((0, 0, 2 * h)), sb.verts.new((0, 0, 0))
    for k in range(4):
        sb.faces.new((eq[k], eq[(k + 1) % 4], top))
        sb.faces.new((eq[(k + 1) % 4], eq[k], bot))
    child("spark", sb, "pal_spark", root)
    cb = bmesh.new()
    box(cb, -0.15, 0.15, -0.15, 0.15, 0.0, 0.05, 0)
    child("chip", cb, "pal_spark", root)
    rb = bmesh.new()
    lathe(rb, [(0.55, 0.01), (0.7, 0.01)], 20)
    child("ring", rb, "pal_spark", root)
    return root


def nodes(root):
    out = [root]
    for c in root.children:
        out += nodes(c)
    return out


def main():
    lp.reset_scene()
    os.makedirs(lp.MODELS_DIR, exist_ok=True)
    report = []
    for name, build in (("common_crown", build_crown), ("common_shard", build_shard),
                        ("common_pillar", build_pillar), ("common_road", build_road),
                        ("common_road_step", build_road_step), ("common_road_hint", build_road_hint),
                        ("common_trail", build_trail)):
        lp.reset_scene()
        root = build()
        objs = nodes(root)
        meshes = [o for o in objs if o.type == "MESH"]
        tris = sum(lp.triangulate_and_count(o) for o in meshes)
        assert tris <= 500, (name, tris)
        path = os.path.join(lp.MODELS_DIR, name + ".glb")
        lp.export_glb(objs, path)
        mats = sorted({m.name for o in meshes for m in o.data.materials})
        print(f"COMMON {name}: {tris} tris, {os.path.getsize(path)} bytes, materials {mats}, "
              f"nodes {[o.name for o in objs]}")
        report.append(name)
    return report


if __name__ == "__main__":
    main()
