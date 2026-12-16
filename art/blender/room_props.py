"""Intro bedroom props 3-6: pendant lamp, chest of drawers, round side table, curtain.

    python3 art/blender/room_props.py      (bpy wheel)  or  blender -b -P art/blender/room_props.py
    -> art/models/room_pendant.glb, room_dresser.glb, room_table.glb, room_curtain.glb

Own designs in the film's mood (Jerry, 2026-12-16: "follow the style, no need to copy").
Rules: art/style-bible.md. Line scale S = 11 x real size, flat shading, solid colours, <= 4 palette keys,
origin bottom centre (hanging things: top centre at the hanging point), front facing Blender -Y.
Parts the game animates on a tap are separate nodes with their origin where they move from.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402  (first: the bpy wheel provides bmesh)
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

S = 11.0
PALETTE = {
    "pal_brass": "#b58d52",           # lamp cap, rim, knobs, curtain rod
    "pal_pendant_glass": "#d9984a",   # amber glass shade
    "pal_lamp_glow": "#ffb860",       # bulb (glows in game)
    "pal_wood_dark": "#5a3d2c",       # walnut carcass, legs, table
    "pal_wood_light": "#a87d56",      # drawer fronts, table top
    "pal_book": "#7d8fa0",            # a slate-blue book on the table
    "pal_curtain": "#f1e3c8",         # warm cream sheer curtain
}


def mat(key):
    return lp.palette_material(key, PALETTE[key])


# ---------------------------------------------------------------- helpers (real metres)

def box(bm, x0, x1, y0, y1, z0, z1, mi=0, bevel=0.0):
    res = bmesh.ops.create_cube(bm, size=1.0)
    vs = res["verts"]
    for v in vs:
        v.co = Vector((x0 if v.co.x < 0 else x1, y0 if v.co.y < 0 else y1, z0 if v.co.z < 0 else z1))
    for f in {f for v in vs for f in v.link_faces}:
        f.material_index = mi
    if bevel > 0:
        edges = list({e for v in vs for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, segments=1, affect="EDGES", profile=0.5)
    return vs


def lathe(bm, profile, sides, mi, cap_bottom=False, cap_top=False, phase=0.0):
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


def cyl(bm, a, b, r, sides=6, mi=0):
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    u = d.cross(up).normalized()
    v = d.cross(u).normalized()
    ra, rb = [], []
    for i in range(sides):
        t = 2 * math.pi * i / sides
        off = (u * math.cos(t) + v * math.sin(t)) * r
        ra.append(bm.verts.new(a + off))
        rb.append(bm.verts.new(b + off))
    for i in range(sides):
        j = (i + 1) % sides
        bm.faces.new((ra[i], ra[j], rb[j], rb[i])).material_index = mi
    bm.faces.new(list(reversed(ra))).material_index = mi
    bm.faces.new(rb).material_index = mi


def node(name, bm, keys, loc=(0, 0, 0)):
    o = lp.new_object(name, bm, [mat(k) for k in keys])
    o.location = loc
    return o


def finish(name, parts):
    """Parent parts to one root, scale real metres to line scale, export."""
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    for o in parts:
        o.location = Vector(o.location) * S
        o.scale = (S, S, S)
        o.parent = root
    bpy.context.view_layer.update()
    tris = sum(lp.triangulate_and_count(o) for o in parts)
    out = os.path.join(lp.MODELS_DIR, name + ".glb")
    bpy.ops.object.select_all(action="DESELECT")
    for o in [root] + parts:
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_yup=True,
                              export_apply=True, export_normals=True, export_materials="EXPORT")
    print(f"ROOM_PROP {name}: {tris} tris, {os.path.getsize(out) / 1024:.1f} KB")


# ---------------------------------------------------------------- props

CORD = 1.6   # real metres of cord above the shade


def build_pendant():
    """Faceted amber glass bell with a brass rim, a bare bulb, brass cap and cord.
    Origin at the hanging point (top of the cord). Nodes: shade (swing), bulb (flash on tap)."""
    keys = ["pal_pendant_glass", "pal_brass", "pal_lamp_glow"]
    top = -CORD                     # shade top sits CORD below the hanging point
    bm = bmesh.new()
    prof = [(0.17, top - 0.26), (0.165, top - 0.22), (0.15, top - 0.15), (0.115, top - 0.08),
            (0.065, top - 0.035), (0.035, top - 0.02)]
    lathe(bm, prof, 12, 0, phase=math.pi / 12)
    lathe(bm, [(0.172, top - 0.27), (0.178, top - 0.255), (0.172, top - 0.24)], 12, 1,
          phase=math.pi / 12)                                                    # brass rim
    lathe(bm, [(0.04, top - 0.03), (0.04, top + 0.05), (0.015, top + 0.07)], 8, 1, cap_top=True)   # cap
    cyl(bm, (0, 0, top + 0.07), (0, 0, 0), 0.006, sides=4, mi=1)               # cord
    shade = node("shade", bm, keys)
    bm = bmesh.new()
    res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.045)
    for v in res["verts"]:
        v.co.z *= 1.25
    for f in bm.faces:
        f.material_index = 2
    bulb = node("bulb", bm, keys, loc=(0, 0, top - 0.12))
    return [shade, bulb]


def build_dresser():
    """Walnut chest: two small drawers over two wide ones, brass knobs, a plinth and short tapered
    feet. Nodes: carcass, drawer_1..drawer_4 (slide out toward -Y on a tap, origin at the back)."""
    keys = ["pal_wood_dark", "pal_wood_light", "pal_brass"]
    Wd, D, H, foot = 0.86, 0.44, 0.84, 0.08
    bm = bmesh.new()
    box(bm, -Wd / 2, Wd / 2, -D / 2, D / 2, foot + 0.04, H, 0, bevel=0.012)                     # body
    box(bm, -Wd / 2 - 0.02, Wd / 2 + 0.02, -D / 2 - 0.02, D / 2 + 0.01, H, H + 0.03, 0, bevel=0.01)  # top
    box(bm, -Wd / 2 + 0.01, Wd / 2 - 0.01, -D / 2 + 0.01, D / 2 - 0.01, foot, foot + 0.05, 0)    # plinth
    for sx in (-1, 1):
        for sy in (-1, 1):
            x, y = sx * (Wd / 2 - 0.05), sy * (D / 2 - 0.05)
            for ring in lathe(bm, [(0.022, 0.0), (0.03, foot)], 6, 0, cap_bottom=True):
                for v in ring:
                    v.co.x += x
                    v.co.y += y
    carcass = node("carcass", bm, keys)
    drawers = []
    gap, inset = 0.014, 0.03
    z0 = foot + 0.06
    rows = [(z0, z0 + 0.22, 1), (z0 + 0.22, z0 + 0.44, 1), (z0 + 0.44, H - 0.03, 2)]
    k = 1
    fy = -D / 2
    for zb, zt, cols in rows:
        for c in range(cols):
            xa = -Wd / 2 + inset + c * (Wd - 2 * inset) / cols
            xb = xa + (Wd - 2 * inset) / cols
            bm = bmesh.new()
            box(bm, gap / 2, xb - xa - gap / 2, -0.02, 0.0, gap / 2, zt - zb - gap / 2, 1, bevel=0.006)
            cz = (zt - zb) / 2
            for kx in ((-0.12, 0.12) if cols == 1 else (0.0,)):
                res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.017)
                for v in res["verts"]:
                    v.co += Vector(((xb - xa) / 2 + kx, -0.03, cz))
                for f in {f for v in res["verts"] for f in v.link_faces}:
                    f.material_index = 2
            # shift so the node origin is the drawer's back-left corner of its front panel
            o = node(f"drawer_{k}", bm, keys, loc=(xa, fy, zb))
            drawers.append(o)
            k += 1
    return [carcass] + drawers


def build_table():
    """Small round side table: thick top with a lip, three splayed legs, a ring stretcher,
    two books on top. Nodes: table, books (hop on a tap)."""
    keys = ["pal_wood_light", "pal_wood_dark", "pal_book", "pal_curtain"]
    R, H = 0.27, 0.56
    bm = bmesh.new()
    lathe(bm, [(R - 0.02, H - 0.04), (R, H - 0.025), (R, H - 0.005), (R - 0.01, H)], 16, 0,
          cap_bottom=True, cap_top=True)
    for i in range(3):
        a = 2 * math.pi * i / 3 + math.pi / 2
        cyl(bm, (0.15 * math.cos(a), 0.15 * math.sin(a), H - 0.04),
            (0.21 * math.cos(a), 0.21 * math.sin(a), 0.0), 0.018, sides=6, mi=1)
    ring = [Vector((0.185 * math.cos(2 * math.pi * i / 9), 0.185 * math.sin(2 * math.pi * i / 9), 0.17))
            for i in range(9)]
    for a, b in zip(ring, ring[1:] + ring[:1]):
        cyl(bm, a, b, 0.009, sides=4, mi=1)
    table = node("table", bm, keys)
    bm = bmesh.new()
    box(bm, -0.11, 0.11, -0.075, 0.075, 0.0, 0.03, 2, bevel=0.004)
    box(bm, -0.105, 0.1, -0.072, 0.072, 0.003, 0.027, 3)                       # page block
    vs = box(bm, -0.09, 0.09, -0.065, 0.065, 0.03, 0.055, 0)
    for v in vs:
        v.co = Vector((v.co.x * math.cos(0.35) - v.co.y * math.sin(0.35),
                       v.co.x * math.sin(0.35) + v.co.y * math.cos(0.35), v.co.z))
    books = node("books", bm, keys, loc=(0.03, -0.04, H))
    return [table, books]


def build_curtain(rng):
    """Sheer cream curtain panel gathered in soft folds on a brass rod, the hem swinging a little.
    Origin at the rod's centre (hanging point). Nodes: rod, curtain (sway on a tap)."""
    keys = ["pal_curtain", "pal_brass"]
    Wc, Hc = 1.1, 2.2
    bm = bmesh.new()
    cyl(bm, (-Wc / 2 - 0.1, 0, 0), (Wc / 2 + 0.1, 0, 0), 0.015, sides=6, mi=1)
    for sx in (-1, 1):
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.03)
        for v in res["verts"]:
            v.co.x += sx * (Wc / 2 + 0.12)
        for f in {f for v in res["verts"] for f in v.link_faces}:
            f.material_index = 1
    rod = node("rod", bm, keys)
    bm = bmesh.new()
    nx, nz = 28, 6
    grid = []
    for j in range(nz + 1):
        t = j / nz                      # 0 at the rod, 1 at the hem
        row = []
        for i in range(nx + 1):
            u = i / nx
            x = -Wc / 2 + Wc * u
            fold = 0.05 * math.sin(u * 7 * 2 * math.pi + 0.3 * math.sin(u * 5)) * (1.0 + 0.5 * t)
            sway = 0.06 * t * t * math.sin(u * 3.0 + 0.7)
            z = -0.03 - Hc * t + (0.02 * math.sin(u * 9) * t if j == nz else 0.0)
            row.append(bm.verts.new((x + rng.uniform(-0.004, 0.004), fold + sway, z)))
        grid.append(row)
    for j in range(nz):
        for i in range(nx):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    # double-sided by thickness: a back copy 1 cm behind keeps it visible from both sides
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.012)
    curtain = node("curtain", bm, keys)
    return [rod, curtain]


def main():
    rng = random.Random(11)
    for name, fn in (("room_pendant", build_pendant), ("room_dresser", build_dresser),
                     ("room_table", build_table), ("room_curtain", lambda: build_curtain(rng))):
        lp.reset_scene()
        finish(name, fn())


main()
