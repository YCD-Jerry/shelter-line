"""Intro bedroom prop 2: the plush bear (original design, not the film's bear).

    python3 art/blender/room_bear.py     (bpy wheel)  or  blender -b -P art/blender/room_bear.py
    -> art/models/room_bear.glb, art/previews/room_bear.png

After the film (Jerry, 2026-12-16: the film is the first reference): a worn tan bear sitting with
its legs out, big round ears, a wide cream muzzle with a grumpy "he"-shaped mouth, small dark eyes,
and a blue-grey T-shirt with a cream patch lettered "kuma". Four palette keys.
Line scale S = 11 x real size (real height ~0.34 m sitting). Origin bottom centre, faces Blender -Y.

Nodes for the tap response:
  body   torso, legs, arms, shirt      (squash / hop: origin at the seat)
  head   head, ears, muzzle, eyes     (nod / tilt: origin at the neck)
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402  (first: the bpy wheel provides bmesh)
import bmesh  # noqa: E402
from mathutils import Euler, Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

S = 11.0
PALETTE = {
    "pal_bear_fur": "#b39678",     # worn tan plush
    "pal_bear_cream": "#e9dccb",   # muzzle, shirt patch
    "pal_bear_dark": "#3a2b2b",    # eyes, nose, mouth, lettering
    "pal_bear_shirt": "#8d9fb3",   # blue-grey T-shirt
}
KEYS = list(PALETTE)
NECK = Vector((0, 0, 0.19))


def mat(key):
    return lp.palette_material(key, PALETTE[key])


def ellipsoid(bm, centre, radii, mi, seg=8, rings=5, rot=(0, 0, 0)):
    res = bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1.0)
    e = Euler(rot)
    for v in res["verts"]:
        p = Vector((v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2]))
        p.rotate(e)
        v.co = p + Vector(centre)
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = mi
    return res["verts"]


def torus(bm, centre, R, r, mi, seg=10, sides=4, squash=1.0):
    loops = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        ring = []
        for j in range(sides):
            b = 2 * math.pi * j / sides + math.pi / 4
            rr = R + r * math.cos(b)
            ring.append(bm.verts.new((centre[0] + rr * math.cos(a), centre[1] + rr * math.sin(a) * squash,
                                      centre[2] + r * math.sin(b))))
        loops.append(ring)
    for i in range(seg):
        a, b = loops[i], loops[(i + 1) % seg]
        for j in range(sides):
            bm.faces.new((a[j], b[j], b[(j + 1) % sides], a[(j + 1) % sides])).material_index = mi


def stroke(bm, p0, p1, w, d, mi):
    """Thin flat bar from p0 to p1 lying on a surface facing -Y (for mouth and lettering)."""
    p0, p1 = Vector(p0), Vector(p1)
    a = p1 - p0
    n = Vector((-a.z, 0, a.x)).normalized() * w / 2
    vs = [bm.verts.new(p) for p in (p0 - n, p1 - n, p1 + n, p0 + n)]
    back = [bm.verts.new(v.co + Vector((0, d, 0))) for v in vs]
    bm.faces.new(list(reversed(vs))).material_index = mi
    for i in range(4):
        j = (i + 1) % 4
        bm.faces.new((vs[i], vs[j], back[j], back[i])).material_index = mi


def build_body(m):
    bm = bmesh.new()
    F, C, D, SH = 0, 1, 2, 3
    ellipsoid(bm, (0, 0.01, 0.10), (0.09, 0.08, 0.10), F, seg=10, rings=6)          # torso (fur)
    # T-shirt: a slightly larger shell, cut off below the waist so the fur belly shows
    shirt = ellipsoid(bm, (0, 0.01, 0.105), (0.096, 0.086, 0.10), SH, seg=10, rings=6)
    cut = [f for f in {f for v in shirt for f in v.link_faces} if f.calc_center_median().z < 0.075]
    bmesh.ops.delete(bm, geom=cut, context="FACES")
    # cream patch with "kuma" lettering on the chest
    py = -0.094
    for v in ellipsoid(bm, (0, py + 0.006, 0.125), (0.045, 0.006, 0.028), C, seg=8, rings=3):
        pass
    k = -0.0
    stroke(bm, (-0.02, py, 0.14), (-0.032, py, 0.125), 0.005, 0.004, D)      # ku
    stroke(bm, (-0.032, py, 0.125), (-0.02, py, 0.11), 0.005, 0.004, D)
    stroke(bm, (0.002, py, 0.135), (0.03, py, 0.135), 0.004, 0.004, D)       # ma
    stroke(bm, (0.004, py, 0.124), (0.028, py, 0.124), 0.004, 0.004, D)
    stroke(bm, (0.016, py, 0.142), (0.016, py, 0.108), 0.004, 0.004, D)
    stroke(bm, (0.008, py, 0.11), (0.03, py, 0.112), 0.004, 0.004, D)
    for sx in (-1, 1):
        ellipsoid(bm, (sx * 0.055, -0.08, 0.038), (0.042, 0.075, 0.038), F, seg=8, rings=4)   # leg
        ellipsoid(bm, (sx * 0.058, -0.15, 0.045), (0.035, 0.014, 0.036), F, seg=8, rings=3)   # foot
        ellipsoid(bm, (sx * 0.095, -0.02, 0.10), (0.032, 0.032, 0.072), F, seg=6, rings=4,
                  rot=(math.radians(-15), math.radians(sx * 22), 0))                         # arm
        ellipsoid(bm, (sx * 0.088, 0.0, 0.155), (0.04, 0.04, 0.03), SH, seg=6, rings=3,
                  rot=(0, math.radians(sx * 30), 0))                                         # sleeve
    return lp.new_object("body", bm, [m[k] for k in KEYS])


def build_head(m):
    bm = bmesh.new()
    F, C, D = 0, 1, 2
    hc = Vector((0, 0, 0.08))                # relative to the neck
    ellipsoid(bm, hc, (0.1, 0.085, 0.085), F, seg=10, rings=6)
    mz = hc + Vector((0, -0.062, -0.022))
    ellipsoid(bm, mz, (0.06, 0.032, 0.042), C, seg=10, rings=4)                 # wide muzzle
    fy = mz.y - 0.032                         # front of the muzzle
    stroke(bm, (-0.012, fy, mz.z + 0.02), (0.012, fy, mz.z + 0.02), 0.007, 0.006, D)           # nose dash
    stroke(bm, (-0.022, fy + 0.006, mz.z - 0.014), (-0.004, fy, mz.z + 0.002), 0.006, 0.008, D)   # grumpy "he" mouth
    stroke(bm, (-0.004, fy, mz.z + 0.002), (0.022, fy + 0.006, mz.z - 0.016), 0.006, 0.008, D)
    for sx in (-1, 1):
        ellipsoid(bm, hc + Vector((sx * 0.038, -0.078, 0.012)), (0.009, 0.005, 0.01), D, seg=6, rings=3)  # eye
        ear = hc + Vector((sx * 0.074, 0.008, 0.058))
        ellipsoid(bm, ear, (0.042, 0.02, 0.04), F, seg=8, rings=3, rot=(0, math.radians(sx * -30), 0))
    return lp.new_object("head", bm, [m[k] for k in KEYS])


def build():
    lp.reset_scene()
    m = {k: mat(k) for k in KEYS}
    body, head = build_body(m), build_head(m)
    root = bpy.data.objects.new("room_bear", None)
    bpy.context.scene.collection.objects.link(root)
    body.parent = root
    head.parent = root
    body.scale = head.scale = (S, S, S)
    head.location = NECK * S
    head.rotation_euler = (math.radians(-4), math.radians(-6), 0)      # head slightly down, sulking
    bpy.context.view_layer.update()
    # sit the lowest point on z = 0
    zmin = min((o.matrix_world @ v.co).z for o in (body, head) for v in o.data.vertices)
    root.location.z -= zmin
    bpy.context.view_layer.update()
    return root, [body, head]


def bake_root_offset(root):
    """Move the root's z offset into the children so the root sits at the bottom centre."""
    dz = root.location.z
    root.location.z = 0
    for c in root.children:
        c.location.z += dz
    bpy.context.view_layer.update()


def main():
    root, objs = build()
    bake_root_offset(root)
    tris = sum(lp.triangulate_and_count(o) for o in objs)
    out = os.path.join(lp.MODELS_DIR, "room_bear.glb")
    bpy.ops.object.select_all(action="DESELECT")
    for o in [root] + objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", use_selection=True, export_yup=True,
                              export_apply=True, export_normals=True, export_materials="EXPORT")
    print(f"ROOM_BEAR {tris} tris, {os.path.getsize(out) / 1024:.1f} KB -> {out}")
    if "--no-preview" not in sys.argv:
        import room_preview
        room_preview.render(os.path.join(lp.PREVIEWS_DIR, "room_bear.png"), target=(0, 0, 1.8), dist=13,
                            line_at=(3.5, -4.0))


main()
