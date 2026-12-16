"""Intro bedroom, first polished prop: the bed (restart of 2026-12-16).

    blender -b -P art/blender/room_bed.py            (or: python3 art/blender/room_bed.py with the bpy wheel)
    -> art/models/room_bed.glb, art/previews/room_bed.png

Rules: art/style-bible.md. Line scale S = 11 x real size, flat shading, solid colours,
material names = palette keys, origin at the bottom centre, front (foot end) facing Blender -Y.
In the film's mood but our own design (Jerry, 2026-12-16: "follow the style, no need to copy"):
an old metal bed with arched head and foot rails and a row of round medallions, a heavy dusty
mauve-pink duvet, puffy pillows with pink blotches, a checked cushion.

Nodes the game can animate on a tap (origin where it "springs" from):
  frame     brass head and foot ends, side rails          (static)
  mattress  white mattress + folded sheet   (static)
  duvet     pink duvet                      (squash/stretch: origin at the mattress top)
  pillow_a  pillow_b                        (bounce: origin under each pillow)
  cushion   checked cushion                 (pop)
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
    "pal_bed_frame": "#8c6a3e",   # old brass / dark gold metal bed
    "pal_linen": "#f4e9ec",       # sheet, pillow ground, light checks
    "pal_bed_pink": "#c98ea4",    # dusty mauve-pink duvet
    "pal_heart": "#e7a2b8",       # pink blotches on the pillows, dark checks on the cushion
}

# real sizes in metres (scaled by S below)
L, W = 2.0, 1.15            # bed length (Y) and width (X)
LEG_H = 0.12
RAIL_TOP = 0.32             # top of side rails
MAT_TOP = 0.50              # top of mattress
HEAD_H = 1.02               # headboard height
HEAD_T = 0.07               # headboard thickness


def mat(key):
    return lp.palette_material(key, PALETTE[key])


def bevel_all(bm, verts, r, seg=1):
    edges = list({e for v in verts for e in v.link_edges})
    bmesh.ops.bevel(bm, geom=edges, offset=r, segments=seg, affect="EDGES", profile=0.5)


def box(bm, x0, x1, y0, y1, z0, z1):
    res = bmesh.ops.create_cube(bm, size=1.0)
    vs = res["verts"]
    for v in vs:
        v.co.x = x0 if v.co.x < 0 else x1
        v.co.y = y0 if v.co.y < 0 else y1
        v.co.z = z0 if v.co.z < 0 else z1
    return vs


def rounded_slab(bm, x_half, z0, z1, y0, y1, r, seg=4):
    """Board in the XZ plane with the two top corners rounded, extruded along Y."""
    pts = [(-x_half, z0), (x_half, z0)]
    for cx, a0 in ((x_half - r, 0.0), (-x_half + r, 90.0)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90.0 * i / seg)
            pts.append((cx + r * math.cos(a), z1 - r + r * math.sin(a)))
    front = [bm.verts.new((x, y0, z)) for x, z in pts]
    back = [bm.verts.new((x, y1, z)) for x, z in pts]
    n = len(pts)
    bm.faces.new(list(reversed(front)))
    bm.faces.new(back)
    for i in range(n):
        bm.faces.new((front[i], front[(i + 1) % n], back[(i + 1) % n], back[i]))
    return front + back


def obj_from(name, bm, mats, origin=(0, 0, 0)):
    """Object whose origin sits at `origin` (bm built in bed space)."""
    for v in bm.verts:
        v.co -= Vector(origin)
    o = lp.new_object(name, bm, mats)
    o.location = origin
    return o


# ---------------------------------------------------------------- parts (real metres, scaled at the end)

def tube(bm, p0, p1, r, sides=6):
    p0, p1 = Vector(p0), Vector(p1)
    axis = (p1 - p0).normalized()
    side = axis.cross(Vector((0, 0, 1)) if abs(axis.z) < 0.9 else Vector((1, 0, 0))).normalized()
    up = axis.cross(side)
    rings = []
    for p in (p0, p1):
        rings.append([bm.verts.new(p + (side * math.cos(2 * math.pi * i / sides) +
                                        up * math.sin(2 * math.pi * i / sides)) * r) for i in range(sides)])
    for i in range(sides):
        j = (i + 1) % sides
        bm.faces.new((rings[0][i], rings[0][j], rings[1][j], rings[1][i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[1])


def ring_xz(bm, cx, y, cz, R, r, seg=8):
    """Small scroll / ring in the XZ plane (the curly bits of an old brass bed)."""
    pts = [Vector((cx + R * math.cos(2 * math.pi * i / seg), y, cz + R * math.sin(2 * math.pi * i / seg)))
           for i in range(seg)]
    for i in range(seg):
        tube(bm, pts[i], pts[(i + 1) % seg], r, sides=4)


def ball(bm, c, r):
    res = bmesh.ops.create_uvsphere(bm, u_segments=6, v_segments=4, radius=r)
    for v in res["verts"]:
        v.co += Vector(c)


def bed_end(bm, y, top, bars, rail_low):
    """Metal bed end: posts with ball finials, an arched top rail, a straight lower rail,
    spindles that follow the arch, and a row of small round medallions under the arch."""
    hx = W / 2 + 0.03
    post_r, bar_r = 0.022, 0.009
    rise = 0.14                                   # how much the arch rises in the middle
    shoulder = top - 0.05 - rise

    def arch_z(x):
        return shoulder + rise * math.cos(x / hx * math.pi / 2)

    for sx in (-1, 1):
        tube(bm, (sx * hx, y, 0), (sx * hx, y, top - rise * 0.6), post_r, sides=8)
        ball(bm, (sx * hx, y, top - rise * 0.6 + 0.03), 0.034)
    n = 10
    pts = [Vector((-hx + 2 * hx * i / n, y, arch_z(-hx + 2 * hx * i / n))) for i in range(n + 1)]
    for a, b in zip(pts, pts[1:]):
        tube(bm, a, b, 0.014)
    tube(bm, (-hx, y, rail_low), (hx, y, rail_low), 0.014)
    for i in range(1, bars):
        x = -hx + 2 * hx * i / bars
        tube(bm, (x, y, rail_low), (x, y, arch_z(x)), bar_r, sides=4)
    mid = rail_low + 0.6 * (shoulder - rail_low)
    for i in range(bars):
        x = -hx + 2 * hx * (i + 0.5) / bars
        ring_xz(bm, x, y, mid, 0.03, 0.006, seg=6)


def build_frame(m):
    bm = bmesh.new()
    bed_end(bm, L / 2 + 0.03, HEAD_H, 9, RAIL_TOP + 0.05)
    bed_end(bm, -L / 2 - 0.03, 0.78, 7, RAIL_TOP)
    for sx in (-1, 1):
        tube(bm, (sx * (W / 2 + 0.03), -L / 2 - 0.03, RAIL_TOP - 0.06), (sx * (W / 2 + 0.03), L / 2 + 0.03, RAIL_TOP - 0.06), 0.02)
    return obj_from("frame", bm, [m["pal_bed_frame"]])


def build_mattress(m):
    bm = bmesh.new()
    vs = box(bm, -W / 2 + 0.01, W / 2 - 0.01, -L / 2 + 0.01, L / 2 - 0.01, RAIL_TOP - 0.06, MAT_TOP)
    bevel_all(bm, vs, 0.04, seg=2)
    # folded-back top sheet band across the bed, lying on the duvet's head edge
    y0 = L / 2 - 0.78
    vs = box(bm, -W / 2 - 0.035, W / 2 + 0.035, y0, y0 + 0.17, MAT_TOP + 0.005, MAT_TOP + 0.085)
    bevel_all(bm, vs, 0.03, seg=2)
    return obj_from("mattress", bm, [m["pal_linen"]])


def build_duvet(m, rng):
    """Quilted duvet: a grid top whose square centres puff up, a rolled edge, and a skirt
    hanging past the mattress with a softly waving hem. Ends before the footboard."""
    bm = bmesh.new()
    nx, ny = 8, 12                      # even: quilt squares are 2 x 2 cells
    x_half = W / 2 - 0.02
    y_head, y_foot = L / 2 - 0.72, -L / 2 + 0.005
    top_z = MAT_TOP + 0.09
    grid = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            x = -x_half + 2 * x_half * i / nx
            y = y_foot + (y_head - y_foot) * j / ny
            centre = 0 < i < nx and 0 < j < ny
            # soft rumpled folds (the film's duvet is plain and heavy, not quilted)
            z = top_z + 0.035 * math.sin(x * 6.0 + y * 2.0) * math.cos(y * 4.5 - x) + rng.uniform(-0.01, 0.01)
            if centre:
                x += rng.uniform(-0.012, 0.012)
                y += rng.uniform(-0.012, 0.012)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    # outer ring of the top, counter-clockwise seen from above (foot edge first)
    ring = [grid[0][i] for i in range(nx + 1)] + [grid[j][nx] for j in range(1, ny + 1)] + \
           [grid[ny][i] for i in range(nx - 1, -1, -1)] + [grid[j][0] for j in range(ny - 1, 0, -1)]

    def out_dir(v):
        dx = 1.0 if abs(v.co.x - x_half) < 1e-3 else (-1.0 if abs(v.co.x + x_half) < 1e-3 else 0.0)
        dy = -1.0 if abs(v.co.y - y_foot) < 1e-3 else (1.0 if abs(v.co.y - y_head) < 1e-3 else 0.0)
        return Vector((dx, dy, 0)).normalized()

    head = [abs(v.co.y - y_head) < 1e-3 for v in ring]
    roll, hem = [], []
    for k, v in enumerate(ring):
        d = out_dir(v)
        if head[k]:                     # head edge tucks under the folded sheet
            roll.append(bm.verts.new(v.co + d * 0.02 + Vector((0, 0, -0.03))))
            hem.append(bm.verts.new(v.co + d * 0.03 + Vector((0, 0, -0.06))))
            continue
        if abs(v.co.y - y_foot) < 1e-3:      # foot edge drops inside the brass foot rail
            d = Vector((d.x, d.y * 0.15, 0))
        roll.append(bm.verts.new(v.co + d * 0.075 + Vector((0, 0, -0.05))))
        wave = 0.022 * math.sin(k * 1.9) + rng.uniform(-0.006, 0.006)
        hem.append(bm.verts.new(v.co + d * (0.10 + 0.02 * math.sin(k * 1.3)) +
                                Vector((0, 0, RAIL_TOP - 0.02 - top_z + wave))))
    n = len(ring)
    for k in range(n):
        k1 = (k + 1) % n
        bm.faces.new((ring[k], roll[k], roll[k1], ring[k1]))
        bm.faces.new((roll[k], hem[k], hem[k1], roll[k1]))
    bm.faces.new(list(reversed(hem)))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return obj_from("duvet", bm, [m["pal_bed_pink"]], origin=(0, (y_head + y_foot) / 2, MAT_TOP))


def pillow_bm(lx, ly, lz, rng, nx=4, ny=3, nz=2):
    """Puffy pillow: a grid box squeezed thin at the rim, full in the middle, corners pinched."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=4, use_grid_fill=True)
    for v in bm.verts:
        x, y, z = v.co
        rim = max(abs(x), abs(y))                   # 0 centre .. 1 rim
        z *= 1.0 - 0.8 * rim ** 3                  # flat rim, full middle
        x *= 1.0 - 0.10 * abs(y) ** 2               # slight waist
        y *= 1.0 - 0.10 * abs(x) ** 2
        v.co = Vector((x * lx / 2, y * ly / 2, z * lz / 2 + lz / 2))
        v.co.z += rng.uniform(-0.004, 0.004)
    return bm


def build_pillows(m, rng):
    objs = []
    for name, x, y, tilt in (("pillow_a", -0.24, L / 2 - 0.30, 0.20), ("pillow_b", 0.27, L / 2 - 0.22, 0.30)):
        bm = pillow_bm(0.62, 0.44, 0.24, rng)
        # lean back against the headboard
        for v in bm.verts:
            v.co = Vector((v.co.x, v.co.y * math.cos(tilt) - v.co.z * math.sin(tilt) * 0.0,
                           v.co.z + max(0.0, v.co.y) * math.sin(tilt)))
        blobs = [Vector((rng.uniform(-0.2, 0.2), rng.uniform(-0.12, 0.12))) for _ in range(3)]
        for f in bm.faces:                      # a few soft pink blotches, like a printed pillowcase
            c = f.calc_center_median()
            if c.z > 0.1 and any((Vector((c.x, c.y)) - b).length < 0.075 for b in blobs):
                f.material_index = 1
        o = lp.new_object(name, bm, [m["pal_linen"], m["pal_heart"]])
        o.location = (x, y, MAT_TOP - 0.01)
        o.rotation_euler = (0, 0, rng.uniform(-0.06, 0.06))
        objs.append(o)
    return objs


def build_cushion(m, rng):
    """Square cushion in a two-tone check, tossed near the foot of the bed."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=True)
    lx, ly, lz = 0.40, 0.40, 0.14
    for v in bm.verts:
        x, y, z = v.co
        rim = max(abs(x), abs(y))
        z *= 1.0 - 0.8 * rim ** 3
        v.co = Vector((x * lx / 2, y * ly / 2, z * lz / 2 + lz / 2))
    for f in bm.faces:
        c = f.calc_center_median()
        i, j = int((c.x / lx + 0.5) * 4), int((c.y / ly + 0.5) * 4)
        f.material_index = (i + j) % 2
    o = lp.new_object("cushion", bm, [m["pal_linen"], m["pal_heart"]])
    o.location = (-0.30, -L / 2 + 0.42, MAT_TOP + 0.10)
    o.rotation_euler = (math.radians(6), math.radians(-4), math.radians(28))
    return o


def build():
    lp.reset_scene()
    rng = random.Random(7)
    m = {k: mat(k) for k in PALETTE}
    objs = [build_frame(m), build_mattress(m), build_duvet(m, rng)] + build_pillows(m, rng) + [build_cushion(m, rng)]
    # one root so the game can place the whole bed; parts scaled to line scale
    root = bpy.data.objects.new("room_bed", None)
    bpy.context.scene.collection.objects.link(root)
    for o in objs:
        o.location = Vector(o.location) * S
        o.scale = (S, S, S)
        o.parent = root
    bpy.context.view_layer.update()
    return root, objs


def main():
    root, objs = build()
    tris = sum(lp.triangulate_and_count(o) for o in objs)
    out = os.path.join(lp.MODELS_DIR, "room_bed.glb")
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_yup=True,
                              export_apply=True, export_normals=True, export_materials="EXPORT")
    print(f"ROOM_BED {tris} tris, {os.path.getsize(out) / 1024:.1f} KB -> {out}")
    if "--no-preview" not in sys.argv:
        import room_preview
        room_preview.render(os.path.join(lp.PREVIEWS_DIR, "room_bed.png"))


main()
