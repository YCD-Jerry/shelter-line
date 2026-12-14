"""Intro (wake) set pieces: glass dome frame, iron bed, heart pillow, tablet, pendant lamp.

Run:  blender -b -P art/blender/wake_kit.py
Writes art/models/wake_dome.glb, wake_bed.glb, wake_pillow_heart.glb, wake_tablet.glb, wake_lamp.glb.

The room is built at "line scale": the line is 1 m wide, so furniture is about
11x real size (a real 0.52 m mattress top becomes 5.7 m). In the game the floor
sits at y = -6.05 so the mattress top is at -0.35 and the road can run across it.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

S = 11.0  # real metres -> game metres for this room

PALETTE = {
    "pal_frame": "#f6f1f4",       # dome struts, white
    "pal_iron": "#4a3f5c",        # bed frame
    "pal_brass": "#e2bd78",       # knobs, lamp caps
    "pal_sheet": "#fbf3f3",       # mattress
    "pal_bed_pink": "#f4b6c8",    # blanket
    "pal_heart": "#f78fb0",       # heart pillow
    "pal_tablet": "#f2f2f6",      # tablet body
    "pal_screen": "#bfe6ff",      # tablet screen (glows in game)
    "pal_glass": "#d9ecf7",       # lamp globe
    "pal_lamp_glow": "#ffc98a",   # bulb (glows in game)
}


def mat(key):
    return lp.palette_material(key, PALETTE[key])


def strut(bm, a, b, w, mat_index=0):
    """Square prism from a to b, side faces only (ends are hidden in joints)."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    up = Vector((0, 0, 1)) if abs(d.z) < 0.9 else Vector((1, 0, 0))
    u = d.cross(up).normalized() * (w / 2)
    v = d.cross(u).normalized() * (w / 2)
    ra = [bm.verts.new(a + u + v), bm.verts.new(a - u + v), bm.verts.new(a - u - v), bm.verts.new(a + u - v)]
    rb = [bm.verts.new(b + u + v), bm.verts.new(b - u + v), bm.verts.new(b - u - v), bm.verts.new(b + u - v)]
    for i in range(4):
        f = bm.faces.new((ra[i], ra[(i + 1) % 4], rb[(i + 1) % 4], rb[i]))
        f.material_index = mat_index


def cyl(bm, a, b, r, sides=6, mat_index=0, caps=True):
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
        f = bm.faces.new((ra[i], ra[(i + 1) % sides], rb[(i + 1) % sides], rb[i]))
        f.material_index = mat_index
    if caps:
        bm.faces.new(list(reversed(ra))).material_index = mat_index
        bm.faces.new(rb).material_index = mat_index


def box(bm, x0, x1, y0, y1, z0, z1, mat_index=0):
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res["verts"]:
        v.co = Vector((x0 if v.co.x < 0 else x1, y0 if v.co.y < 0 else y1, z0 if v.co.z < 0 else z1))
    faces = {f for v in res["verts"] for f in v.link_faces}
    for f in faces:
        f.material_index = mat_index
    return res["verts"]


def ball(bm, c, r, mat_index):
    res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in res["verts"]:
        v.co += Vector(c)
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = mat_index


def build_dome():
    """Lat-long geodesic-looking dome, radius 60 m, triangulated cells."""
    R, segs, rings = 60.0, 20, 6
    bm = bmesh.new()
    pts = []
    for j in range(rings + 1):
        el = math.radians(90 * j / rings)
        row = []
        for i in range(segs):
            az = 2 * math.pi * (i + 0.5 * (j % 2)) / segs
            row.append(Vector((R * math.cos(el) * math.cos(az), R * math.cos(el) * math.sin(az), R * math.sin(el))))
        pts.append(row)
    w = 0.55
    for j in range(rings):
        for i in range(segs):
            a, b = pts[j][i], pts[j][(i + 1) % segs]
            if j > 0 or True:
                strut(bm, a, b, w)
            top = rings - 1 == j
            c = pts[j + 1][i] if not top else Vector((0, 0, R))
            if not top or i % 4 == 0:
                strut(bm, a, c, w)
            if not top:
                strut(bm, b, pts[j + 1][i], w * 0.8)
    # Base ring sits on the floor.
    for i in range(segs):
        a, b = pts[0][i], pts[0][(i + 1) % segs]
        strut(bm, a + Vector((0, 0, 0.3)), b + Vector((0, 0, 0.3)), 1.2)
    return lp.new_object("wake_dome", bm, [mat("pal_frame")])


def build_bed():
    """Iron bed, long axis along Blender Y, head at +Y, foot (front) at -Y. Real size x S."""
    L, W = 2.1 * S, 1.7 * S
    bm = bmesh.new()
    # 0 iron, 1 brass, 2 sheet, 3 blanket
    base_z0, base_z1, top = 0.25 * S, 0.38 * S, 0.52 * S
    box(bm, -W / 2, W / 2, -L / 2, L / 2, base_z0, base_z1, 0)
    mvs = box(bm, -W / 2 + 0.2, W / 2 - 0.2, -L / 2 + 0.2, L / 2 - 0.2, base_z1, top, 2)
    # Blanket: covers the foot two thirds and hangs over the sides.
    rng = random.Random(4)
    bl = bmesh.ops.subdivide_edges  # noqa: F841  (kept simple: a few cut loops below)
    xs = [-W / 2 - 0.25, -W / 4, 0, W / 4, W / 2 + 0.25]
    ys = [-L / 2 - 0.25, -L / 4, 0, L / 6]
    grid = [[bm.verts.new((x, y, top + 0.25 + rng.uniform(-0.25, 0.35))) for x in xs] for y in ys]
    for r in range(len(ys) - 1):
        for c in range(len(xs) - 1):
            bm.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c])).material_index = 3
    # Drapes down the two long sides and the foot.
    drop = base_z1 - 0.3
    for r in range(len(ys) - 1):
        for side, c in ((0, 0), (1, len(xs) - 1)):
            a, b = grid[r][c], grid[r + 1][c]
            a2 = bm.verts.new((a.co.x, a.co.y, drop))
            b2 = bm.verts.new((b.co.x, b.co.y, drop))
            f = bm.faces.new((a, b, b2, a2) if side == 0 else (b, a, a2, b2))
            f.material_index = 3
    for c in range(len(xs) - 1):
        a, b = grid[0][c], grid[0][c + 1]
        a2 = bm.verts.new((a.co.x, a.co.y, drop))
        b2 = bm.verts.new((b.co.x, b.co.y, drop))
        bm.faces.new((b, a, a2, b2)).material_index = 3
    # Legs.
    for x in (-W / 2 + 0.3, W / 2 - 0.3):
        for y in (-L / 2 + 0.3, L / 2 - 0.3):
            cyl(bm, (x, y, 0), (x, y, base_z0), 0.35, 6, 0)
    # Headboard: tall posts, two rails, vertical bars, brass knobs.
    hy = L / 2 + 0.1
    hh = 1.15 * S
    r_post = 0.03 * S
    for x in (-W / 2, W / 2):
        cyl(bm, (x, hy, 0), (x, hy, hh), r_post, 8, 0)
        ball(bm, (x, hy, hh + r_post * 1.6), r_post * 1.8, 1)
    for z in (0.62 * S, 1.05 * S):
        cyl(bm, (-W / 2, hy, z), (W / 2, hy, z), r_post * 0.8, 6, 0)
    n_bars = 7
    for k in range(1, n_bars + 1):
        x = -W / 2 + W * k / (n_bars + 1)
        cyl(bm, (x, hy, 0.62 * S), (x, hy, 1.05 * S), r_post * 0.45, 5, 0, caps=False)
    # Low foot rail only (the road crosses near the foot).
    fy = -L / 2 - 0.1
    for x in (-W / 2, W / 2):
        cyl(bm, (x, fy, 0), (x, fy, top), r_post, 8, 0)
        ball(bm, (x, fy, top + r_post * 1.6), r_post * 1.8, 1)
    return lp.new_object("wake_bed", bm, [mat("pal_iron"), mat("pal_brass"), mat("pal_sheet"), mat("pal_bed_pink")])


def build_pillow_heart():
    """Puffy heart pillow lying flat, point toward -Y. Real 0.5 m wide x S."""
    n = 22
    outline = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        outline.append((x, y))
    sc = 0.5 * S / 34.0
    h = 0.16 * S
    bm = bmesh.new()
    cy = 2.0 * sc
    rings = []
    for z, k in ((0.0, 0.82), (h * 0.5, 1.0), (h, 0.82)):
        rings.append([bm.verts.new((x * sc * k, (y + 2.5) * sc * k, z)) for x, y in outline])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    for ring, z, rev in ((rings[0], 0.0, True), (rings[-1], h, False)):
        c = bm.verts.new((0, cy, z + (0.25 * h if not rev else 0)))
        for i in range(n):
            tri = (ring[i], ring[(i + 1) % n], c)
            bm.faces.new(tuple(reversed(tri)) if rev else tri)
    return lp.new_object("wake_pillow_heart", bm, [mat("pal_heart")])


def build_tablet():
    W, L, T = 0.25 * S, 0.18 * S, 0.012 * S
    bm = bmesh.new()
    box(bm, -W / 2, W / 2, -L / 2, L / 2, 0, T, 0)
    m = 0.012 * S
    box(bm, -W / 2 + m, W / 2 - m, -L / 2 + m, L / 2 - m, T, T + 0.02, 1)
    return lp.new_object("wake_tablet", bm, [mat("pal_tablet"), mat("pal_screen")])


def build_lamp():
    """Glass globe pendant. Origin at the bottom of the globe; the cord runs 30 m up."""
    r = 0.15 * S
    bm = bmesh.new()
    res = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
    for v in res["verts"]:
        v.co.z += r
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = 0
    ball(bm, (0, 0, r), r * 0.35, 1)
    cyl(bm, (0, 0, 2 * r - 0.1), (0, 0, 2 * r + 0.45), 0.45, 8, 2)
    cyl(bm, (0, 0, 2 * r + 0.45), (0, 0, 2 * r + 30.0), 0.06, 4, 2, caps=False)
    return lp.new_object("wake_lamp", bm, [mat("pal_glass"), mat("pal_lamp_glow"), mat("pal_brass")])


def main():
    lp.reset_scene()
    os.makedirs(lp.MODELS_DIR, exist_ok=True)
    for build, limit in ((build_dome, 5000), (build_bed, 5000), (build_pillow_heart, 500),
                         (build_tablet, 500), (build_lamp, 500)):
        obj = build()
        tris = lp.triangulate_and_count(obj)
        assert tris <= limit, (obj.name, tris)
        lp.export_glb([obj], os.path.join(lp.MODELS_DIR, obj.name + ".glb"))
        dims = tuple(round(d, 1) for d in obj.dimensions)
        print(f"KIT {obj.name}: {tris} tris, materials {[m.name for m in obj.data.materials]}, size {dims}")


if __name__ == "__main__":
    main()
