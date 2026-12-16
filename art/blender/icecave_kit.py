"""Chorus 1, part 1: the ice-pillar cave (bars 25-28). Real-time kit, low poly, flat shaded.

Run:  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P art/blender/icecave_kit.py
Writes art/models/icecave_icicles.glb, icecave_crystal.glb, icecave_vault.glb, icecave_mouth.glb
and a preview art/previews/icecave_kit.png.

Pieces (Blender Z up, exported Y up; game +X = Blender +X, game +Z = Blender -Y):
- icecave_icicles: a cluster of icicles hanging from a rock cap. ORIGIN AT THE TOP (the ceiling
  attachment), icicles hang down to about -9 m. The game lights them from the tip upward with a
  shader that reads the vertex height, so keep the longest icicle near -9 m.
- icecave_crystal: a cluster of hexagonal ice crystals, origin at the bottom centre, ~5 m tall.
- icecave_vault: one tunnel segment, 50 m long along X, 60 m wide, roof ~20 m above the road,
  walls down to -12 m (under the corridor's floor blocks); the game repeats it along the cave. Faces point inward. Origin on the tunnel axis at road
  height (z = 0), so the game puts it on the road's diagonal at y = 0.
- icecave_mouth: an end wall with a jagged opening (cave entrance/exit), plane at x = 0, facing
  -X and +X (double sided material in game). Origin at road height on the opening's axis.
Materials are palette keys (pal_*); the game replaces them with its own glow materials.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

PAL = {
    "pal_rock_dark": "#141c2b",
    "pal_rock_frost": "#2a3b55",
    "pal_ice_glow": "#7fd2ec",
    "pal_crystal_glow": "#5fb8d8",
}


def mat(k):
    return lp.palette_material(k, PAL[k])


def cone(bm, base, r, length, sides, rng, mi, down=True, rings=3, jit=0.12):
    """Faceted cone/icicle from `base` pointing down (or up). Returns created faces."""
    s = -1 if down else 1
    loops = []
    for i in range(rings):
        t = i / rings
        rr = r * (1 - t) ** 0.9
        ring = []
        off = rng.uniform(0, math.tau)
        for k in range(sides):
            a = k / sides * math.tau + off
            j = 1 + rng.uniform(-jit, jit)
            ring.append(bm.verts.new((base[0] + math.cos(a) * rr * j,
                                      base[1] + math.sin(a) * rr * j,
                                      base[2] + s * length * t)))
        loops.append(ring)
    tip = bm.verts.new((base[0] + rng.uniform(-0.1, 0.1) * r, base[1] + rng.uniform(-0.1, 0.1) * r, base[2] + s * length))
    faces = []
    for i in range(rings - 1):
        a, b = loops[i], loops[i + 1]
        for k in range(sides):
            q = (a[k], a[(k + 1) % sides], b[(k + 1) % sides], b[k])
            faces.append(bm.faces.new(q if down else q[::-1]))
    last = loops[-1]
    for k in range(sides):
        tri = (last[k], last[(k + 1) % sides], tip)
        faces.append(bm.faces.new(tri if down else tri[::-1]))
    cap = bm.faces.new(loops[0][::-1] if down else loops[0])
    faces.append(cap)
    for f in faces:
        f.material_index = mi
    return faces


def icicles(rng):
    bm = bmesh.new()
    # rock cap: a squashed blob, top at z = 0.6
    lp.add_blob(bm, (0, 0, 0.1), 1.6, rng, subdiv=1, squash=0.35, amount=0.2, mat_index=0)
    spec = [((0, 0), 0.75, 9.0), ((1.0, 0.3), 0.5, 6.0), ((-0.9, 0.5), 0.55, 6.8), ((0.3, -1.0), 0.42, 4.6),
            ((-0.4, -0.8), 0.35, 3.4), ((1.1, -0.7), 0.3, 2.6)]
    for (x, y), r, L in spec:
        cone(bm, (x, y, 0.15), r, L, 6, rng, 1, down=True, rings=3)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return lp.new_object("icecave_icicles", bm, [mat("pal_rock_dark"), mat("pal_ice_glow")])


def prism(bm, base, axis, r, length, rng, mi, tip=0.25):
    """Hexagonal crystal with a pyramid tip along `axis`."""
    axis = Vector(axis).normalized()
    up = Vector((0, 0, 1)) if abs(axis.z) < 0.95 else Vector((1, 0, 0))
    u = axis.cross(up).normalized()
    v = axis.cross(u).normalized()
    base = Vector(base)
    r0, r1 = [], []
    for k in range(6):
        a = k / 6 * math.tau
        d = u * math.cos(a) + v * math.sin(a)
        r0.append(bm.verts.new(base + d * r))
        r1.append(bm.verts.new(base + d * r * 0.92 + axis * length * (1 - tip)))
    t = bm.verts.new(base + axis * length)
    fs = []
    for k in range(6):
        j = (k + 1) % 6
        fs.append(bm.faces.new((r0[k], r0[j], r1[j], r1[k])))
        fs.append(bm.faces.new((r1[k], r1[j], t)))
    fs.append(bm.faces.new(r0[::-1]))
    for f in fs:
        f.material_index = mi


def crystal(rng):
    bm = bmesh.new()
    prism(bm, (0, 0, 0.0), (0, 0, 1), 0.55, 5.2, rng, 0)
    for k in range(6):
        a = k / 6 * math.tau + rng.uniform(-0.3, 0.3)
        tilt = rng.uniform(0.35, 0.7)
        ax = (math.cos(a) * tilt, math.sin(a) * tilt, 1)
        prism(bm, (math.cos(a) * 0.45, math.sin(a) * 0.45, 0.0), ax, rng.uniform(0.25, 0.42), rng.uniform(1.8, 3.8), rng, 0)
    zmin = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= zmin           # origin on the lowest point (bottom centre)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return lp.new_object("icecave_crystal", bm, [mat("pal_crystal_glow")])


ROOF = 20.0
FLOOR = -12.0
HALF_W = 27.0   # corridor-sized (docs/handoff.md "建模范围"); the game repeats the segment


def section_profile(rng):
    """Cross-section (y, z) of the tunnel from the left floor, over the roof, to the right floor."""
    pts = []
    n = 16
    for i in range(n + 1):
        a = math.pi * i / n                      # 0 .. pi
        y = -math.cos(a) * HALF_W
        z = FLOOR + (ROOF - FLOOR) * math.sin(a) ** 0.55
        pts.append((y, z))
    return pts


def vault(rng):
    bm = bmesh.new()
    prof = section_profile(rng)
    L, segs = 50.0, 5
    grid = []
    for i in range(segs + 1):
        x = -L / 2 + L * i / segs
        row = []
        for j, (y, z) in enumerate(prof):
            edge = j in (0, len(prof) - 1)
            jy = 0 if edge else rng.uniform(-3.0, 3.0)
            jz = 0 if edge else rng.uniform(-2.5, 2.5)
            jx = 0 if i in (0, segs) else rng.uniform(-2.5, 2.5)
            row.append(bm.verts.new((x + jx, y + jy, z + jz)))
        grid.append(row)
    for i in range(segs):
        for j in range(len(prof) - 1):
            f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            f.material_index = 1 if rng.random() < 0.22 else 0
    # abyss floor
    fl = [bm.verts.new((sx * L / 2, sy * HALF_W, FLOOR)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    bm.faces.new(fl).material_index = 0
    # rock stalactites hanging from the roof (big, dark; the lit icicles are separate)
    for _ in range(36):
        x = rng.uniform(-L / 2 + 4, L / 2 - 4)
        y = rng.uniform(-HALF_W * 0.85, HALF_W * 0.85)
        a = math.acos(max(-1, min(1, -y / HALF_W)))
        z = FLOOR + (ROOF - FLOOR) * math.sin(a) ** 0.55 + 1.5
        cone(bm, (x, y, z), rng.uniform(0.9, 2.2), rng.uniform(2.5, 7), 5, rng, 0 if rng.random() < 0.7 else 1, down=True, rings=2, jit=0.2)
    # normals inward: point toward the tunnel axis
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for f in bm.faces:
        c = f.calc_center_median()
        if f.normal.dot(Vector((0, -c.y, 6 - c.z))) < 0 and c.z > FLOOR + 0.1:
            f.normal_flip()
    return lp.new_object("icecave_vault", bm, [mat("pal_rock_dark"), mat("pal_rock_frost")])


def mouth(rng):
    """End wall (plane x = 0) with a jagged opening; the opening is ~34 m wide and ~17 m high, the wall 60 m wide."""
    bm = bmesh.new()
    n = 28
    inner, outer = [], []
    for k in range(n):
        a = k / n * math.tau
        # opening: wide ellipse whose bottom is cut by the abyss floor
        ry, rz = 17.0, 15.0
        y = math.cos(a) * ry * rng.uniform(0.9, 1.05)
        z = 2 + math.sin(a) * rz * rng.uniform(0.9, 1.05)
        z = max(z, FLOOR)
        inner.append(bm.verts.new((rng.uniform(-1.5, 1.5), y, z)))
        oy = math.cos(a) * HALF_W
        oz = 4 + math.sin(a) * 40
        oz = min(max(oz, FLOOR - 2), ROOF + 6)
        outer.append(bm.verts.new((0, oy, oz)))
    for k in range(n):
        j = (k + 1) % n
        bm.faces.new((inner[k], inner[j], outer[j], outer[k])).material_index = 0
    # ice fringe hanging from the top of the opening
    for k in range(n):
        v = inner[k].co
        if v.z > 4:
            for _ in range(2):
                cone(bm, (rng.uniform(-1, 1), v.y + rng.uniform(-2, 2), v.z + 1.2), rng.uniform(0.6, 1.3),
                     rng.uniform(2, 6), 5, rng, 1, down=True, rings=2, jit=0.15)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return lp.new_object("icecave_mouth", bm, [mat("pal_rock_dark"), mat("pal_ice_glow")])


def preview(objs, path):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720
    try:
        sc.render.engine = "BLENDER_WORKBENCH"
    except TypeError:
        pass
    sh = sc.display.shading
    sh.light = "STUDIO"
    sh.color_type = "MATERIAL"
    sh.show_cavity = True
    sc.display.shading.background_type = "VIEWPORT" if hasattr(sh, "background_type") else None
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.lens = 28
    cam.location = (-160, -120, 40)
    d = Vector((0, 0, -4)) - cam.location
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    lp.reset_scene()
    rng = random.Random(25)
    out = {}
    for name, fn in (("icecave_icicles", icicles), ("icecave_crystal", crystal), ("icecave_vault", vault), ("icecave_mouth", mouth)):
        o = fn(rng)
        path = os.path.join(lp.MODELS_DIR, name + ".glb")
        lp.export_glb([o], path)
        out[name] = (lp.triangulate_and_count(o), os.path.getsize(path))
    # preview: lay the small pieces in front of the vault
    objs = list(bpy.context.scene.objects)
    by = {o.name: o for o in objs}
    by["icecave_mouth"].location = (50, 0, 0)
    by["icecave_icicles"].location = (-20, -20, 20)
    by["icecave_icicles"].scale = (2, 2, 2)
    by["icecave_crystal"].location = (-20, 10, 0)
    by["icecave_crystal"].scale = (3, 3, 3)
    os.makedirs(lp.PREVIEWS_DIR, exist_ok=True)
    try:
        preview(objs, os.path.join(lp.PREVIEWS_DIR, "icecave_kit.png"))
    except Exception as e:  # preview is a convenience, never block the export
        print("preview failed:", e)
    for k, (tris, size) in out.items():
        print(f"{k}: {tris} tris, {size} bytes")


main()
