"""Drop 2 (meadow, bars 33-48) real-time kit for game/sections/meadow/section.js.

Run:   "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b -P art/blender/meadow2_kit.py
Writes art/models/meadow2_*.glb and art/previews/meadow2_kit.png.

Kit (docs/handoff.md "建模范围"): a small set of modules placed many times along the on-camera corridor
  block, block_stone      ground blocks (1 x 1 m footprint, 6 m tall, origin bottom centre; scaled in x/z only)
  tree_round, tree_tall   trees that stand close to the camera; bush; grass; flower; rock; pillar
Hero object: tree (the swing tree). No clouds or far scenery: the corridor fades into fog and sky colour.

Everything is flat-shaded low poly with palette materials (pal_*); the game recolours by key.
Animated parts are separate nodes (origin = pivot):
  meadow2_tree.glb   tree_trunk, tree_crown (shakes), tree_swing (origin on the branch, swings about X)
  meadow2_cloud.glb  cloud_a, cloud_b, cloud_c (pick one each)
The old meadow_kit.py / meadow_*.glb are left alone.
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

PALETTE = {
    "pal_grass": "#9cc443",        # tuft (the shader darkens the root and lights the tip)
    "pal_petal": "#fbfaf2",
    "pal_petal_yellow": "#ffd64a",
    "pal_flower_eye": "#f2b21c",
    "pal_stem": "#6e9b34",
    "pal_stone": "#cfc6b4",        # weighty grey-beige rock (not candy)
    "pal_stone_dark": "#9c927f",
    "pal_moss": "#86b43c",
    "pal_bark": "#6b5444",
    "pal_bark_dark": "#4d3c31",
    "pal_leaf": "#3f7a35",
    "pal_leaf_light": "#79b046",
    "pal_rope": "#d9c7a4",
    "pal_seat": "#8a6243",
    "pal_cloud": "#ffffff",
    "pal_cloud_shade": "#c8d6ec",
    "pal_grass_top": "#8cc23c",
    "pal_earth": "#7a5c3e",
}


def mat(key):
    return lp.palette_material(key, PALETTE[key])


def finish(name, bm, keys, loc=(0, 0, 0)):
    obj = lp.new_object(name, bm, [mat(k) for k in keys])
    obj.location = loc
    return obj


# ---------------------------------------------------------------- grass tuft (~24 tris)
def build_grass():
    rng = random.Random(3)
    bm = bmesh.new()
    for k in range(5):
        a = rng.uniform(0, 2 * math.pi)
        d = rng.uniform(0.02, 0.22)
        cx, cy = d * math.cos(a), d * math.sin(a)
        w = rng.uniform(0.055, 0.085)
        h = rng.uniform(0.32, 0.7)
        lean = rng.uniform(0.06, 0.2)
        face = rng.uniform(0, math.pi)
        px, py = math.cos(face) * w, math.sin(face) * w
        lx, ly = lean * math.cos(a), lean * math.sin(a)
        b0 = bm.verts.new((cx - px, cy - py, 0.0)); b1 = bm.verts.new((cx + px, cy + py, 0.0))
        m0 = bm.verts.new((cx - px * 0.6 + lx * 0.45, cy - py * 0.6 + ly * 0.45, h * 0.55))
        m1 = bm.verts.new((cx + px * 0.6 + lx * 0.45, cy + py * 0.6 + ly * 0.45, h * 0.55))
        tip = bm.verts.new((cx + lx, cy + ly, h))
        bm.faces.new((b0, b1, m1, m0)); bm.faces.new((m0, m1, tip))
    return finish("meadow2_grass", bm, ["pal_grass"])


# ---------------------------------------------------------------- flower (~44 tris), origin at the stem base
def build_flower():
    bm = bmesh.new()
    h = 0.42
    s0 = bm.verts.new((-0.012, 0, 0)); s1 = bm.verts.new((0.012, 0, 0))
    s2 = bm.verts.new((0.012, 0.01, h)); s3 = bm.verts.new((-0.012, 0.01, h))
    f = bm.faces.new((s0, s1, s2, s3)); f.material_index = 2
    centre = Vector((0, 0.01, h + 0.01))
    n = 6
    for i in range(n):
        a0 = 2 * math.pi * i / n
        a1 = a0 + 2 * math.pi / n * 0.82
        r = 0.11
        inner0 = centre + Vector((math.cos(a0) * 0.035, math.sin(a0) * 0.035, 0))
        inner1 = centre + Vector((math.cos(a1) * 0.035, math.sin(a1) * 0.035, 0))
        am = (a0 + a1) / 2
        tip = centre + Vector((math.cos(am) * r, math.sin(am) * r, 0.018))
        v = [bm.verts.new(p) for p in (inner0, tip, inner1)]
        bm.faces.new(v).material_index = 0
    eye = [bm.verts.new(centre + Vector((math.cos(2 * math.pi * i / 5) * 0.035, math.sin(2 * math.pi * i / 5) * 0.035, 0.012)))
           for i in range(5)]
    top = bm.verts.new(centre + Vector((0, 0, 0.03)))
    for i in range(5):
        bm.faces.new((eye[i], eye[(i + 1) % 5], top)).material_index = 1
    return finish("meadow2_flower", bm, ["pal_petal", "pal_flower_eye", "pal_stem"])


# ---------------------------------------------------------------- stone pillar, 40 m tall, flat grassy top
def build_pillar():
    rng = random.Random(11)
    bm = bmesh.new()
    rings = []
    z = 0.0
    r = 3.3
    while z < 38.5:
        rings.append((z, r, 0.07))
        step = rng.uniform(2.2, 4.2)
        # a ledge: the next ring juts out a little, then steps back in (layered rock)
        rings.append((z + 0.35, r * rng.uniform(1.04, 1.1), 0.05))
        z += step
        r = max(2.35, r * rng.uniform(0.93, 1.01))
    rings.append((39.6, 2.55, 0.03))
    rings.append((40.0, 2.62, 0.0))
    bands, top, loops = lp.add_prism(bm, rings, 8, rng, mat_for_band=lambda i: 1 if i % 2 else 0, cap_top=True, twist=0.07)
    # grass cap: lip that hangs over the edge, flat top exactly at z = 40
    res = bmesh.ops.extrude_face_region(bm, geom=[top])
    nv = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    c = sum((v.co for v in nv), Vector()) / len(nv)
    for v in nv:
        v.co = Vector((c.x + (v.co.x - c.x) * 1.12, c.y + (v.co.y - c.y) * 1.12, 40.35))
    for f in bm.faces:
        if f.calc_center_median().z > 39.9:
            f.material_index = 2
    for v in bm.verts:                  # origin at the bottom (convention)
        v.co.z = max(0.0, v.co.z)
    return finish("meadow2_pillar", bm, ["pal_stone", "pal_stone_dark", "pal_moss"])


# ---------------------------------------------------------------- giant tree with a swing
def build_tree():
    rng = random.Random(21)
    objs = []
    # trunk: flared roots, thick bole, three big limbs
    bm = bmesh.new()
    lp.add_prism(bm, [(0, 4.6, 0.12), (0.8, 3.2, 0.08), (3.5, 2.5, 0.05), (9, 2.2, 0.05), (14, 2.0, 0.04), (17, 1.7, 0.0)],
                 9, rng, mat_for_band=lambda i: 0 if i else 1, cap_top=True, twist=0.18)
    limbs = [((1, 0.2), 13.0, 14, 1.25), ((-0.8, 0.7), 14.0, 13, 1.1), ((-0.3, -1), 15.0, 12, 1.0), ((0.6, -0.5), 16.0, 10, 0.9)]
    for (dx, dy), h, L, rad in limbs:
        n = math.hypot(dx, dy); dx, dy = dx / n, dy / n
        _, _, loops = lp.add_prism(bm, [(0, rad, 0.0), (L * 0.5, rad * 0.7, 0.04), (L, rad * 0.4, 0.0)], 6, rng,
                                   mat_for_band=lambda i: 0, cap_top=True)
        for ring in loops:
            for v in ring:
                t = v.co.z / L
                v.co = Vector((v.co.x + dx * L * 0.9 * t, v.co.y + dy * L * 0.9 * t, h + v.co.z * 0.55))
    # the swing branch: a long low limb reaching +X at ~10 m
    _, _, loops = lp.add_prism(bm, [(0, 0.85, 0.0), (9, 0.6, 0.03), (17, 0.35, 0.0)], 6, rng, mat_for_band=lambda i: 0, cap_top=True)
    for ring in loops:
        for v in ring:
            t = v.co.z / 17
            v.co = Vector((v.co.z, v.co.y + v.co.x * 0.0, 9.0 + v.co.x + 1.6 * t - 0.6 * t * t))
    for v in bm.verts:
        v.co.z = max(0.0, v.co.z)
    objs.append(finish("tree_trunk", bm, ["pal_bark", "pal_bark_dark"]))

    # crown: a broad umbrella of clumps (separate node so the game can shake it)
    bm = bmesh.new()
    blobs = [((0, 0, 24), 12.5, 0.55)]
    for k in range(12):
        a = k / 12 * 2 * math.pi + 0.3
        r = rng.uniform(13, 18)
        blobs.append(((r * math.cos(a), r * math.sin(a), rng.uniform(18, 22)), rng.uniform(6.5, 8.5), 0.6))
    for k in range(7):
        a = k / 7 * 2 * math.pi + 1.0
        r = rng.uniform(5, 10)
        blobs.append(((r * math.cos(a), r * math.sin(a), rng.uniform(26, 30)), rng.uniform(6.5, 8), 0.7))
    for k in range(5):                      # low hanging clumps on the swing side and around
        a = k / 5 * 2 * math.pi + 0.1
        blobs.append(((19 * math.cos(a), 19 * math.sin(a), rng.uniform(15.5, 17.5)), rng.uniform(4.5, 5.5), 0.65))
    for cpos, rad, sq in blobs:
        lp.add_blob(bm, cpos, rad, rng, subdiv=2, squash=sq, amount=0.1, mat_index=0)
    bm.normal_update()
    for f in bm.faces:
        if f.normal.z > 0.35:
            f.material_index = 1
    objs.append(finish("tree_crown", bm, ["pal_leaf", "pal_leaf_light"]))

    # swing: origin on the branch at x = 12 (two ropes 7.5 m, plank seat)
    bm = bmesh.new()
    top_z = 9.0 + 1.6 * (12 / 17) - 0.6 * (12 / 17) ** 2
    L = 7.6
    for sy in (-0.85, 0.85):
        r0 = bm.verts.new((-0.05, sy - 0.05, 0)); r1 = bm.verts.new((0.05, sy + 0.05, 0))
        r2 = bm.verts.new((0.05, sy + 0.05, -L)); r3 = bm.verts.new((-0.05, sy - 0.05, -L))
        bm.faces.new((r0, r1, r2, r3)).material_index = 0
        q0 = bm.verts.new((0.05, sy - 0.05, 0)); q1 = bm.verts.new((-0.05, sy + 0.05, 0))
        q2 = bm.verts.new((-0.05, sy + 0.05, -L)); q3 = bm.verts.new((0.05, sy - 0.05, -L))
        bm.faces.new((q0, q1, q2, q3)).material_index = 0
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res["verts"]:
        v.co = Vector((v.co.x * 0.55, v.co.y * 2.1, v.co.z * 0.12 - L))
    for f in bm.faces:
        if f.calc_center_median().z < -L + 0.3:
            f.material_index = 1
    objs.append(finish("tree_swing", bm, ["pal_bark_dark", "pal_bark"], loc=(12.0, 0.0, top_z - 0.75)))
    return objs


# ---------------------------------------------------------------- cumulus clouds (3 variants)
def build_clouds():
    objs = []
    for idx, (seed, w) in enumerate(((5, 1.0), (8, 1.35), (13, 0.8))):
        rng = random.Random(seed)
        bm = bmesh.new()
        n = 7 + idx * 2
        for k in range(n):
            x = rng.uniform(-30, 30) * w
            y = rng.uniform(-9, 9)
            big = 1 - abs(x) / (34 * w)
            r = rng.uniform(9, 14) * (0.55 + 0.6 * big)
            lp.add_blob(bm, (x, y, r * 0.35 + rng.uniform(0, 4) * big), r, rng, subdiv=1, squash=0.8, amount=0.08)
        # flat-ish base
        for v in bm.verts:
            if v.co.z < 0:
                v.co.z = 0.0                 # flat base, origin at the bottom
        bm.normal_update()
        for f in bm.faces:
            f.material_index = 1 if f.normal.z < -0.2 else 0
        objs.append(finish("cloud_" + "abc"[idx], bm, ["pal_cloud", "pal_cloud_shade"], loc=(0, idx * 90.0, 0)))
    return objs


# ---------------------------------------------------------------- ground blocks (the terrain is made of these)
def build_block(name, top_key, side_key, jitter=0.0, seed=1):
    """1 x 1 m footprint, 6 m tall, origin at the bottom centre. Top edge chamfered, a 0.25 m lip of the top colour."""
    rng = random.Random(seed)
    bm = bmesh.new()
    H, LIP, CH = 6.0, 0.25, 0.06
    def ring(z, half):
        return [bm.verts.new((x * half, y * half, z)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    r0, r1, r2 = ring(0.0, 0.5), ring(H - LIP, 0.5), ring(H - CH, 0.5)
    r3 = ring(H, 0.5 - CH)
    if jitter:
        for v in r3:
            v.co.z += rng.uniform(-jitter, jitter)
    for lo, hi, mi in ((r0, r1, 1), (r1, r2, 0), (r2, r3, 0)):
        for i in range(4):
            f = bm.faces.new((lo[i], lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i])); f.material_index = mi
    bm.faces.new(r3).material_index = 0
    return finish(name, bm, [top_key, side_key])


# ---------------------------------------------------------------- trees and bushes that stand close to the camera
def build_tree_round():
    rng = random.Random(51)
    bm = bmesh.new()
    lp.add_prism(bm, [(0, 0.45, 0.05), (2.6, 0.32, 0.03), (3.4, 0.26, 0.0)], 7, rng, mat_for_band=lambda i: 2, cap_top=True)
    for c, r in (((0, 0, 4.6), 2.4), ((1.1, 0.4, 3.9), 1.7), ((-1.0, -0.5, 4.0), 1.6), ((0.2, -0.2, 5.8), 1.5)):
        lp.add_blob(bm, c, r, rng, subdiv=1, squash=0.85, amount=0.1)
    bm.normal_update()
    for f in bm.faces:
        if f.material_index != 2:
            f.material_index = 1 if f.normal.z > 0.3 else 0
    return finish("meadow2_tree_round", bm, ["pal_leaf", "pal_leaf_light", "pal_bark"])


def build_tree_tall():
    rng = random.Random(53)
    bm = bmesh.new()
    lp.add_prism(bm, [(0, 0.4, 0.04), (3.0, 0.28, 0.0)], 7, rng, mat_for_band=lambda i: 2, cap_top=True)
    for z0, r, h in ((2.4, 2.6, 4.2), (4.8, 2.0, 3.8), (7.0, 1.4, 3.6)):
        _, _, loops = lp.add_prism(bm, [(z0, r, 0.05), (z0 + h, 0.12, 0.0)], 8, rng, mat_for_band=lambda i: 0, cap_top=True, cap_bottom=True)
    bm.normal_update()
    for f in bm.faces:
        if f.material_index != 2:
            f.material_index = 1 if f.normal.z > 0.45 else 0
    return finish("meadow2_tree_tall", bm, ["pal_leaf", "pal_leaf_light", "pal_bark"])


def build_bush():
    rng = random.Random(57)
    bm = bmesh.new()
    for c, r in (((0, 0, 0.55), 0.8), ((0.7, 0.2, 0.4), 0.55), ((-0.6, -0.2, 0.45), 0.6)):
        lp.add_blob(bm, c, r, rng, subdiv=1, squash=0.8, amount=0.1)
    for v in bm.verts:
        v.co.z = max(0.0, v.co.z)
    bm.normal_update()
    for f in bm.faces:
        f.material_index = 1 if f.normal.z > 0.3 else 0
    return finish("meadow2_bush", bm, ["pal_leaf", "pal_leaf_light"])


# ---------------------------------------------------------------- chunky rock (debris)
def build_rock():
    rng = random.Random(41)
    bm = bmesh.new()
    lp.add_blob(bm, (0, 0, 0.45), 0.6, rng, subdiv=1, squash=0.75, amount=0.22)
    bm.normal_update()
    for f in bm.faces:
        f.material_index = 0 if f.normal.z > 0.2 else 1
    return finish("meadow2_rock", bm, ["pal_stone", "pal_stone_dark"])


# ---------------------------------------------------------------- preview
def preview(groups, path):
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except TypeError:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    scene.render.resolution_x, scene.render.resolution_y = 1600, 900
    world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs[0].default_value = lp.hex_rgba("#5b8fd8"); bg.inputs[1].default_value = 0.9
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 3.2
    so = bpy.data.objects.new("sun", sun); so.rotation_euler = (math.radians(50), 0, math.radians(35))
    scene.collection.objects.link(so)
    # lay the kit out on a line
    x = 0.0
    for objs, scale in groups:
        for o in objs:
            if o.parent is None:
                o.scale = (scale, scale, scale)
                o.location = (o.location.x * scale, o.location.y * scale, o.location.z * scale)
        bpy.context.view_layer.update()
        minx = min((o.matrix_world @ Vector(c)).x for o in objs for c in o.bound_box) if objs else 0
        maxx = max((o.matrix_world @ Vector(c)).x for o in objs for c in o.bound_box) if objs else 0
        for o in objs:
            o.location.x += x - minx
        x += (maxx - minx) + 4
    bpy.context.view_layer.update()
    cam = bpy.data.cameras.new("cam"); cam.type = "ORTHO"; cam.ortho_scale = x * 1.02
    co = bpy.data.objects.new("cam", cam); scene.collection.objects.link(co); scene.camera = co
    co.location = (x / 2, -200, 40); co.rotation_euler = (math.radians(84), 0, 0)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    lp.reset_scene()
    os.makedirs(lp.MODELS_DIR, exist_ok=True)
    jobs = [("meadow2_grass", build_grass, 120), ("meadow2_flower", build_flower, 120), ("meadow2_pillar", build_pillar, 1500),
            ("meadow2_tree", build_tree, 5000), ("meadow2_rock", build_rock, 200),
            ("meadow2_block", lambda: build_block("meadow2_block", "pal_grass_top", "pal_earth"), 40),
            ("meadow2_block_stone", lambda: build_block("meadow2_block_stone", "pal_stone", "pal_stone_dark", 0.08, 3), 40),
            ("meadow2_tree_round", build_tree_round, 500), ("meadow2_tree_tall", build_tree_tall, 500), ("meadow2_bush", build_bush, 300)]
    built = []
    total = 0
    for name, fn, limit in jobs:
        objs = fn()
        objs = objs if isinstance(objs, list) else [objs]
        tris = sum(lp.triangulate_and_count(o) for o in objs)
        assert tris <= limit, (name, tris)
        path = os.path.join(lp.MODELS_DIR, name + ".glb")
        lp.export_glb(objs, path)
        kb = os.path.getsize(path) / 1024; total += kb
        dims = [tuple(round(d, 1) for d in o.dimensions) for o in objs]
        print(f"KIT {name}: {tris} tris, {kb:.1f} KB, nodes {[o.name for o in objs]}, size {dims}")
        built.append((objs, name))
    print(f"KIT total {total:.1f} KB")
    scale = {"meadow2_grass": 8, "meadow2_flower": 8, "meadow2_rock": 6, "meadow2_cloud": 0.25, "meadow2_bush": 3, "meadow2_block": 2, "meadow2_block_stone": 2}
    for objs, name in built:
        if name == "meadow2_cloud":
            for i, o in enumerate(objs):
                o.location = (i * 30.0, 0, 0)
    preview([(objs, scale.get(name, 1.0)) for objs, name in built], os.path.join(lp.PREVIEWS_DIR, "meadow2_kit.png"))


main()
