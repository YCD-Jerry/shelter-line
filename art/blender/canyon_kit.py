"""主歌 1 峡谷段（canyon，第 17–24 小节）的实时模型。

    "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P art/blender/canyon_kit.py

按 docs/handoff.md「建模范围」只做走廊里的小积木：路两边的地形全是高低错落的红岩块（游戏里实例化铺满）。
导出（art/models/）：
  canyon_blocks.glb block（1×1×1 米、顶边小倒角）、block_band（中间一圈浅色岩层）、block_chip（缺一角）
  canyon_tree.glb   峡谷边的大树：trunk（树干）+ canopy（树冠，单独一个物件，游戏里让它随风摆）
  canyon_props.glb  hoodoo（石笋，高 6 米）、shrub（灌木）、rock（碎石）、cloud（积云，约 60 米宽）
和一张预览图 art/previews/canyon_kit.png。

规矩（docs/handoff.md）：1 单位 = 1 米；Blender Z 朝上，导出 Y 朝上；原点在底面中心；只用纯色，
材质名就是调色板键（pal_*）；每个模型最多 4 个材质；平面着色。
这个脚本自带工具函数，不依赖别的脚本。
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.normpath(os.path.join(HERE, ".."))
MODELS = os.path.join(ART, "models")
PREVIEWS = os.path.join(ART, "previews")

PAL = {
    "pal_rock_dark": "#5e2416",   # 背光、底部碎石坡
    "pal_rock": "#a2462a",        # 砂岩主色
    "pal_rock_band": "#c97a4c",   # 浅色岩层
    "pal_rock_cap": "#8c6a3e",    # 台地顶（稀疏的草和土）
    "pal_rock_top": "#cf8656",    # 岩块顶面（俯视时看到最多的面）
    "pal_bark": "#4a2e22",
    "pal_leaf_dark": "#1c4029",
    "pal_leaf": "#2f6a3a",
    "pal_shrub": "#3a5a2c",
    "pal_cloud": "#ffffff",
}


def lin(h):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (out[0], out[1], out[2], 1.0)


def mat(key):
    m = bpy.data.materials.get(key)
    if m:
        return m
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = lin(PAL[key])
    b.inputs["Roughness"].default_value = 1.0
    m.diffuse_color = lin(PAL[key])
    return m


def finish(name, bm, keys):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for k in keys:
        me.materials.append(mat(k))
    for p in me.polygons:
        p.use_smooth = False
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


# ---------------------------------------------------------------- layered rock (mesa, butte, wall, hoodoo)
def layered_rock(name, rng, sides, rx, ry, layers, talus=None, cap_mat=3):
    """Stacked strata. layers = [(height, shrink, mat_index)], bottom to top; each layer is a vertical
    cliff band, the next one steps in by `shrink` (a ledge). talus = (height, spread) sloped skirt at
    the bottom. Footprint is an irregular ellipse (rx, ry). Materials: 0 dark, 1 rock, 2 band, 3 cap."""
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    def prof(a):
        return 1 + 0.13 * math.sin(3 * a + ph[0]) + 0.07 * math.sin(5 * a + ph[1]) + 0.05 * math.sin(8 * a + ph[2])
    angles = [2 * math.pi * s / sides + rng.uniform(-0.25, 0.25) * 2 * math.pi / sides for s in range(sides)]
    base = [prof(a) * (1 + rng.uniform(-0.06, 0.06)) for a in angles]
    bm = bmesh.new()

    def ring(z, k, jit):
        out = []
        for s, a in enumerate(angles):
            r = base[s] * k * (1 + rng.uniform(-jit, jit))
            out.append(bm.verts.new((rx * r * math.cos(a), ry * r * math.sin(a), z)))
        return out

    def band(lo, hi, mi):
        for s in range(sides):
            f = bm.faces.new((lo[s], lo[(s + 1) % sides], hi[(s + 1) % sides], hi[s]))
            f.material_index = mi

    z = 0.0
    k = 1.0
    prev = None
    if talus:
        th, spread = talus
        lo = ring(-1.5, 1.0 + spread, 0.05)
        hi = ring(th, 1.0, 0.03)
        band(lo, hi, 0)
        z = th
        prev = hi
    for (h, shrink, mi) in layers:
        h *= rng.uniform(0.75, 1.25)
        lo = ring(z, k, 0.03) if prev is None else prev
        if h > 2.5 * min(rx, ry) / 10:          # tall band: a middle ring that bulges or erodes
            mid = ring(z + h * rng.uniform(0.35, 0.65), k * rng.uniform(0.97, 1.02), 0.06)
            band(lo, mid, mi)
            lo = mid
        z += h
        hi = ring(z, k * (1 - 0.02 * rng.random()), 0.04)
        band(lo, hi, mi)
        k2 = k - shrink
        if shrink > 0:
            inner = ring(z, k2, 0.015)
            band(hi, inner, 3 if mi != 0 else 0)   # ledge (flat, catches light)
            prev = inner
        else:
            prev = hi
        k = k2
    top = bm.faces.new(prev)
    top.material_index = cap_mat
    # hand-cut look: push vertices a little
    for v in bm.verts:
        v.co.x += rng.uniform(-0.012, 0.012) * rx
        v.co.y += rng.uniform(-0.012, 0.012) * ry
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return finish(name, bm, ["pal_rock_dark", "pal_rock", "pal_rock_band", "pal_rock_cap"])


def make_mesa(rng):
    L = [(5, 0.03, 1), (2.2, 0.0, 2), (6, 0.04, 1), (1.6, 0.02, 2), (5, 0.03, 1), (2.4, 0.0, 2), (4.2, 0.0, 1)]
    return layered_rock("mesa", rng, 22, 22, 21, L, talus=(7, 0.32))


def make_butte(rng):
    L = [(6, 0.18, 1), (2.0, 0.0, 2), (9, 0.06, 1), (1.6, 0.02, 2), (8, 0.05, 1), (2.2, 0.0, 2), (7, 0.08, 1),
         (1.4, 0.0, 2), (5, 0.0, 1)]
    return layered_rock("butte", rng, 18, 13, 12.5, L, talus=(12, 0.7))


def make_wall(rng):
    L = [(6, 0.02, 1), (2.4, 0.0, 2), (7, 0.03, 1), (1.8, 0.0, 2), (6, 0.03, 1), (2.6, 0.0, 2), (5, 0.02, 1)]
    return layered_rock("wall", rng, 26, 46, 15, L, talus=(8, 0.2))


def make_hoodoo(rng):
    # a slim stack of rounded rock with a dark cap stone; 6 m tall
    L = [(1.4, 0.12, 1), (0.5, 0.0, 2), (1.3, 0.1, 1), (0.4, 0.0, 2), (1.1, -0.15, 1), (0.6, 0.0, 0)]
    return layered_rock("hoodoo", rng, 8, 1.15, 1.05, L, talus=(0.7, 0.5), cap_mat=0)


# ---------------------------------------------------------------- corridor blocks (unit size, origin bottom centre)
def make_block(name, band=False, chip=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, 0.5))
    top = [e for e in bm.edges if all(v.co.z > 0.99 for v in e.verts)]
    bmesh.ops.bevel(bm, geom=top, offset=0.07, segments=1, affect="EDGES")
    if band:   # a pale stratum around the middle of the sides
        res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0.42), plane_no=(0, 0, 1))
        res = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0.58), plane_no=(0, 0, 1))
    if chip:   # knock one top corner off
        v = max(bm.verts, key=lambda v: v.co.x + v.co.y + v.co.z)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0.32, 0.32, 0.9),
                               plane_no=Vector((1, 1, 1)).normalized(), clear_outer=True)
        bmesh.ops.contextual_create(bm, geom=[e for e in bm.edges if e.is_boundary])
    for f in bm.faces:
        c = f.calc_center_median()
        if f.normal.z > 0.5:
            f.material_index = 1
        elif band and 0.42 < c.z < 0.58 and abs(f.normal.z) < 0.5:
            f.material_index = 2
        else:
            f.material_index = 0
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return finish(name, bm, ["pal_rock", "pal_rock_top", "pal_rock_band"])


# ---------------------------------------------------------------- tree, shrub, rock, cloud
def blob(bm, c, r, rng, sq=1.0, amt=0.14, sub=1, mi=0, flat_bottom=None):
    res = bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
    for v in res["verts"]:
        v.co.z *= sq
        v.co *= 1 + rng.uniform(-amt, amt)
        v.co += Vector(c)
        if flat_bottom is not None and v.co.z < flat_bottom:
            v.co.z = flat_bottom
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = mi


def limb(bm, p0, p1, r0, r1, sides=6):
    p0, p1 = Vector(p0), Vector(p1)
    d = (p1 - p0).normalized()
    a = d.orthogonal().normalized()
    b = d.cross(a)
    rings = []
    for p, r in ((p0, r0), (p1, r1)):
        rings.append([bm.verts.new(p + (a * math.cos(t) + b * math.sin(t)) * r)
                      for t in (2 * math.pi * s / sides for s in range(sides))])
    for s in range(sides):
        bm.faces.new((rings[0][s], rings[0][(s + 1) % sides], rings[1][(s + 1) % sides], rings[1][s]))
    bm.faces.new(rings[1])


def make_tree(rng):
    bm = bmesh.new()
    limb(bm, (0, 0, -0.5), (0.3, 0.2, 5.5), 1.0, 0.65, 7)
    for (dx, dy, dz) in ((5.5, 1.2, 9.5), (-4.5, 2.5, 9.0), (1.0, -5.5, 9.2), (-1.5, 3.5, 10.5)):
        limb(bm, (0.3, 0.2, 5.0), (dx, dy, dz), 0.55, 0.22, 5)
    limb(bm, (0, 0, 0.2), (2.2, -0.8, -0.4), 0.55, 0.2, 5)     # root flare
    limb(bm, (0, 0, 0.2), (-1.8, -1.6, -0.4), 0.5, 0.2, 5)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    trunk = finish("trunk", bm, ["pal_bark"])
    bm = bmesh.new()
    # broad, flat-topped canopy (wind-shaped canyon tree)
    pts = [(0, 0, 11.2, 4.6), (5.0, 1.0, 10.2, 3.8), (-4.6, 2.2, 10.0, 3.7), (1.2, -5.0, 10.0, 3.6), (-1.6, 4.6, 10.8, 3.6),
           (3.8, -3.2, 10.6, 3.2), (-4.0, -2.8, 10.4, 3.2), (4.2, 4.0, 10.8, 3.0), (0.5, 1.5, 13.0, 3.4), (-2.5, -0.5, 12.6, 3.0),
           (2.8, 0.2, 12.4, 3.0), (6.8, -0.8, 9.6, 2.4), (-6.6, 0.6, 9.4, 2.4)]
    for i, (x, y, z, r) in enumerate(pts):
        blob(bm, (x, y, z), r, rng, sq=0.72, amt=0.12, sub=2, mi=0 if (i % 3) else 1)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    canopy = finish("canopy", bm, ["pal_leaf", "pal_leaf_dark"])
    return trunk, canopy


def make_shrub(rng):
    bm = bmesh.new()
    for (x, y, z, r) in ((0, 0, 0.55, 0.75), (0.55, 0.2, 0.45, 0.55), (-0.45, -0.25, 0.4, 0.5)):
        blob(bm, (x, y, z), r, rng, sq=0.8, amt=0.18, sub=1, flat_bottom=0.0)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return finish("shrub", bm, ["pal_shrub"])


def make_rock(rng):
    bm = bmesh.new()
    blob(bm, (0, 0, 0.35), 0.8, rng, sq=0.6, amt=0.28, sub=0, flat_bottom=-0.1)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return finish("rock", bm, ["pal_rock"])


def make_cloud(rng):
    bm = bmesh.new()
    pts = [(0, 0, 9, 12), (13, 2, 6, 9), (-13, -1, 6, 9.5), (6, -3, 13, 9), (-6, 3, 12, 8.5), (22, 0, 3.5, 6), (-22, 1, 3.5, 6),
           (1, 1, 17, 7), (-17, -2, 9, 6)]
    for (x, y, z, r) in pts:
        blob(bm, (x, y, z), r, rng, sq=0.95, amt=0.08, sub=2, flat_bottom=0.0)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return finish("cloud", bm, ["pal_cloud"])


# ---------------------------------------------------------------- export
def export(objs, fname):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    path = os.path.join(MODELS, fname)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True,
                              export_apply=True, export_normals=True, export_materials="EXPORT")
    print(f"  {fname}: {sum(tris(o) for o in objs)} tris, {os.path.getsize(path) / 1024:.1f} KB  "
          + ", ".join(f"{o.name}={tris(o)}" for o in objs))
    return path


def preview(groups):
    scn = bpy.context.scene
    x = 0
    for objs, w in groups:
        for o in objs:
            o.location.x += x + w / 2
        x += w + 8
    world = bpy.data.worlds.new("w")
    scn.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lin("#3f74c4")
    bg.inputs["Strength"].default_value = 0.9
    sun = bpy.data.lights.new("sun", "SUN")
    sun.energy = 4.0
    sun.color = (1.0, 0.86, 0.7)
    so = bpy.data.objects.new("sun", sun)
    so.rotation_euler = (math.radians(50), 0, math.radians(-35))
    scn.collection.objects.link(so)
    cd = bpy.data.cameras.new("cam")
    cd.lens = 22
    co = bpy.data.objects.new("cam", cd)
    co.location = (x / 2, -210, 32)
    co.rotation_euler = (math.radians(86), 0, 0)
    scn.collection.objects.link(co)
    scn.camera = co
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE", "BLENDER_WORKBENCH"):
        try:
            scn.render.engine = eng
            break
        except TypeError:
            continue
    scn.render.resolution_x, scn.render.resolution_y = 1600, 600
    scn.render.filepath = os.path.join(PREVIEWS, "canyon_kit.png")
    bpy.ops.render.render(write_still=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    os.makedirs(MODELS, exist_ok=True)
    os.makedirs(PREVIEWS, exist_ok=True)
    rng = random.Random(1717)
    for old in ("canyon_mesa.glb", "canyon_wall.glb"):          # v1 far giants, replaced by the corridor kit
        if os.path.exists(os.path.join(MODELS, old)):
            os.remove(os.path.join(MODELS, old))
    blocks = [make_block("block"), make_block("block_band", band=True), make_block("block_chip", chip=True)]
    export(blocks, "canyon_blocks.glb")
    trunk, canopy = make_tree(rng)
    export([trunk, canopy], "canyon_tree.glb")
    hoodoo = make_hoodoo(rng)
    shrub = make_shrub(rng)
    rock = make_rock(rng)
    cloud = make_cloud(rng)
    export([hoodoo, shrub, rock, cloud], "canyon_props.glb")
    for i, b in enumerate(blocks):
        b.scale = (6, 6, 4 + 3 * i)
    cloud.location.z = 40
    preview([([b], 8) for b in blocks] + [([trunk, canopy], 16), ([hoodoo], 4), ([shrub], 2), ([rock], 2), ([cloud], 1)])
    tot = sum(os.path.getsize(os.path.join(MODELS, f)) for f in os.listdir(MODELS) if f.startswith("canyon_"))
    print(f"canyon total {tot / 1024:.1f} KB")


main()
