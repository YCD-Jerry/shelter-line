"""Intro bedroom, first polished prop: the bed (restart of 2026-12-16).

    blender -b -P art/blender/room_bed.py            (or: python3 art/blender/room_bed.py with the bpy wheel)
    -> art/models/room_bed.glb, art/previews/room_bed.png

Rules: art/style-bible.md. Line scale S = 11 x real size, flat shading, solid colours,
material names = palette keys, origin at the bottom centre, front (foot end) facing Blender -Y.
Original design: a single bed with a cream rounded headboard, pink quilted duvet folded back
over a white sheet, two puffy pillows and one heart cushion.

Nodes the game can animate on a tap (origin where it "springs" from):
  frame     headboard, rails, legs (no footboard)          (static)
  mattress  white mattress + folded sheet   (static)
  duvet     pink duvet                      (squash/stretch: origin at the mattress top)
  pillow_a  pillow_b                        (bounce: origin under each pillow)
  heart     heart cushion                   (pop: origin under it)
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
    "pal_bed_frame": "#efe4d2",   # warm cream painted wood
    "pal_linen": "#f7f4ef",       # mattress, sheet, pillows
    "pal_bed_pink": "#f0a3ba",    # duvet (pink is allowed on the bed only)
    "pal_heart": "#e4849f",       # heart cushion, one step deeper than the duvet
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

def build_frame(m):
    bm = bmesh.new()
    hx = W / 2 + 0.04
    # headboard at +Y, rounded top corners, a slightly thicker cap rail on top
    vs = rounded_slab(bm, hx, 0.0, HEAD_H, L / 2, L / 2 + HEAD_T, 0.22, seg=5)
    bevel_all(bm, vs, 0.012)
    # two inset panels on the headboard face (reads at 40 deg as soft grooves)
    for px in (-hx / 2, hx / 2):
        vs = box(bm, px - hx / 2 + 0.08, px + hx / 2 - 0.08, L / 2 - 0.012, L / 2, MAT_TOP + 0.12, HEAD_H - 0.16)
        bevel_all(bm, vs, 0.01)
    # no footboard: the duvet hangs freely over the foot end (cleaner silhouette from the 40 deg camera)
    vs = box(bm, -hx, hx, -L / 2 - 0.03, -L / 2 + 0.01, LEG_H, RAIL_TOP)
    bevel_all(bm, vs, 0.01)
    # side rails
    for sx in (-1, 1):
        x0, x1 = sorted((sx * (W / 2 + 0.04), sx * (W / 2 - 0.02)))
        vs = box(bm, x0, x1, -L / 2, L / 2, LEG_H, RAIL_TOP)
        bevel_all(bm, vs, 0.01)
    # turned legs under the four corners (8-sided, tapering)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx, cy = sx * (W / 2 - 0.0), (L / 2 + HEAD_T / 2) if sy > 0 else (-L / 2 + 0.01)
            rings = []
            for z, r in ((0.0, 0.028), (LEG_H, 0.04)):
                rings.append([bm.verts.new((cx + r * math.cos(2 * math.pi * i / 8 + math.pi / 8),
                                            cy + r * math.sin(2 * math.pi * i / 8 + math.pi / 8), z))
                              for i in range(8)])
            for i in range(8):
                bm.faces.new((rings[0][i], rings[0][(i + 1) % 8], rings[1][(i + 1) % 8], rings[1][i]))
            bm.faces.new(list(reversed(rings[0])))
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
    y_head, y_foot = L / 2 - 0.72, -L / 2 - 0.01
    top_z = MAT_TOP + 0.06
    grid = []
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            x = -x_half + 2 * x_half * i / nx
            y = y_foot + (y_head - y_foot) * j / ny
            centre = i % 2 == 1 and j % 2 == 1
            z = top_z + (0.045 if centre else 0.0) + rng.uniform(-0.006, 0.006)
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
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2, use_grid_fill=True)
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
    for name, x, y, tilt in (("pillow_a", -0.26, L / 2 - 0.30, 0.20), ("pillow_b", 0.26, L / 2 - 0.26, 0.26)):
        bm = pillow_bm(0.54, 0.38, 0.20, rng)
        # lean back against the headboard
        for v in bm.verts:
            v.co = Vector((v.co.x, v.co.y * math.cos(tilt) - v.co.z * math.sin(tilt) * 0.0,
                           v.co.z + max(0.0, v.co.y) * math.sin(tilt)))
        o = lp.new_object(name, bm, [m["pal_linen"]])
        o.location = (x, y, MAT_TOP - 0.01)
        o.rotation_euler = (0, 0, rng.uniform(-0.06, 0.06))
        objs.append(o)
    return objs


def build_heart(m):
    """Heart cushion: heart outline (two arcs + point), puffy, standing up leaning on the pillows."""
    pts = []
    n = 18
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        z = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x / 17 * 0.21, z / 17 * 0.21))
    bm = bmesh.new()
    depth = 0.09
    zmin = min(p[1] for p in pts)
    rings = []
    for y, k in ((-depth / 2, 0.80), (-depth / 4, 0.97), (depth / 4, 0.97), (depth / 2, 0.80)):
        rings.append([bm.verts.new((x * k, y, (z - zmin) * k + (1 - k) * 0.17)) for x, z in pts])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    cf = bm.faces.new(list(reversed(rings[0])))
    cb = bm.faces.new(rings[-1])
    # puff the two big faces: poke a centre vertex outwards
    for f, s in ((cf, -1), (cb, 1)):
        r = bmesh.ops.poke(bm, faces=[f])
        for v in r["verts"]:
            v.co.y += s * 0.035
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    o = lp.new_object("heart", bm, [m["pal_heart"]])
    o.location = (0.04, L / 2 - 0.47, MAT_TOP + 0.02)
    o.rotation_euler = (math.radians(-32), 0, math.radians(10))
    return o


def build():
    lp.reset_scene()
    rng = random.Random(7)
    m = {k: mat(k) for k in PALETTE}
    objs = [build_frame(m), build_mattress(m), build_duvet(m, rng)] + build_pillows(m, rng) + [build_heart(m)]
    # one root so the game can place the whole bed; parts scaled to line scale
    root = bpy.data.objects.new("room_bed", None)
    bpy.context.scene.collection.objects.link(root)
    for o in objs:
        o.location = Vector(o.location) * S
        o.scale = (S, S, S)
        o.parent = root
    bpy.context.view_layer.update()
    return root, objs


def preview(objs, path):
    """40-degree look like the game camera, with a 1 m pink line block for scale."""
    scn = bpy.context.scene
    floor = bmesh.new()
    box(floor, -40, 40, -40, 40, -0.2, 0.0)
    lp.new_object("floor", floor, [lp.palette_material("pal_floor_prev", "#d8c3a8")])
    line = bmesh.new()
    box(line, 9.5, 10.5, -16, -6, 0, 1)
    lp.new_object("line", line, [lp.palette_material("pal_line", "#ff6fae")])
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scn.collection.objects.link(cam)
    cam.data.lens = 40
    target = Vector((2, -2, 4))
    d = Vector((0.55, -1.0, 1.05)).normalized() * 46
    cam.location = target + d
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
    scn.camera = cam
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    scn.collection.objects.link(sun)
    sun.data.energy = 4.5
    sun.data.angle = math.radians(12)
    sun.rotation_euler = (math.radians(48), 0, math.radians(-35))
    scn.world = bpy.data.worlds.new("w")
    scn.world.use_nodes = True
    bg = scn.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = lp.hex_rgba("#dcecf2")
    bg.inputs[1].default_value = 0.55
    scn.render.engine = "CYCLES"
    scn.cycles.samples = 48
    scn.cycles.use_denoising = True
    scn.render.resolution_x, scn.render.resolution_y = 1280, 720
    scn.view_settings.view_transform = "AgX"
    scn.render.filepath = path
    bpy.ops.render.render(write_still=True)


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
        preview(objs, os.path.join(lp.PREVIEWS_DIR, "room_bed.png"))


main()
