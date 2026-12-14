"""Intro (wake), high-quality pass: the glass-dome bedroom in the morning.

Run:  blender -b -P art/blender/hq_wake.py
Builds the room procedurally (cloth-simulated blanket and plush heart pillows, wrought-iron bed,
plank floor, knitted rug, plant, nightstand, pendant globes), lights it with a low morning sun
through the dome, and renders art/previews/hq_wake_portrait.png and hq_wake_landscape.png with
Cycles. Also saves the scene to art/blender/out/hq_wake.blend for baking and export later.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import hq_lib as hq  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

S = 11.0                 # real metres -> game metres in this room
FLOOR_Y = -6.5           # game y of the floor surface
DOME_AT = (26.0, 0.0)    # (along, lateral) of the dome centre, from the tablet
DOME_R = 44.0
BED_AT = (5.0, -2.0)
BED_ROT = -math.pi / 4   # head of the bed toward the left of the screen
SEGMENTS = [5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 5.4, 3.6, 3.6, 1.8, 5.4, 5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 3.6,
            5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 5.4, 3.6, 3.6, 3.6, 5.4, 3.6]
HEAD_AT = 14.0
NIGHT = os.environ.get("HQ_VARIANT", "") == "night"   # the opening: night, glow stars on the dome

rng = random.Random(21)


# ---------------------------------------------------------------- materials
def polka(name, base, dot, density=0.55, radius=0.3):
    """Fabric with big soft polka dots (the film's pink-dot pillows and sofa)."""
    m = hq.pbr(name, base, rough=0.9, sheen=0.7)
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sc = nt.nodes.new("ShaderNodeVectorMath")
    sc.operation = "SCALE"
    sc.inputs["Scale"].default_value = density
    nt.links.new(tc.outputs["Object"], sc.inputs[0])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(sc.outputs[0], sep.inputs[0])
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(sep.outputs["X"], comb.inputs["X"])
    nt.links.new(sep.outputs["Y"], comb.inputs["Y"])
    fr = nt.nodes.new("ShaderNodeVectorMath")
    fr.operation = "FRACTION"
    nt.links.new(comb.outputs[0], fr.inputs[0])
    sub = nt.nodes.new("ShaderNodeVectorMath")
    sub.operation = "SUBTRACT"
    sub.inputs[1].default_value = (0.5, 0.5, 0.0)
    nt.links.new(fr.outputs[0], sub.inputs[0])
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(sub.outputs[0], ln.inputs[0])
    edge = nt.nodes.new("ShaderNodeMapRange")
    edge.inputs["From Min"].default_value = radius - 0.02
    edge.inputs["From Max"].default_value = radius + 0.02
    edge.inputs["To Min"].default_value = 1.0
    edge.inputs["To Max"].default_value = 0.0
    nt.links.new(ln.outputs["Value"], edge.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = lp.hex_rgba(base)
    mix.inputs["B"].default_value = lp.hex_rgba(dot)
    nt.links.new(edge.outputs[0], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    return m


def build_motes(M, n=90):
    """Floating specks of light; bloom turns them into soft sparkles."""
    mat = hq.pbr("pal_mote", "#ffffff", emit="#fff6ea", emit_strength=9.0)
    bm = bmesh.new()
    for _ in range(n):
        a, l = rng.uniform(-30, 60), rng.uniform(-30, 30)
        gx, gz = at(a, l)
        c = g2b(gx, FLOOR_Y + rng.uniform(3, 30), gz)
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rng.uniform(0.06, 0.16))
        for v in res["verts"]:
            v.co += c
    o = hq.mesh_obj("motes", bm, [mat], smooth=True)
    o.visible_shadow = False
    return o


NIGHT_LOOK = {
    "bloom": 0.9, "bloom_threshold": 0.66, "bloom_tint": (1.0, 0.85, 0.6),
    "contrast": 1.2, "pivot": 0.3, "saturation": 1.15, "gain": 0.6, "vignette": 0.3,
    "shadow_col": "#140e22", "split": 0.45,
}

DREAMY = {
    "bloom": 0.5, "bloom_threshold": 0.85, "bloom_tint": (0.95, 1.0, 1.0),
    "contrast": 1.05, "pivot": 0.6, "saturation": 1.05, "vignette": 0.08,
    "shadow_col": "#5a6a7a", "split": 0.15, "high_col": "#eef8fc", "split_hi": 0.2,
}


def materials():
    return {
        "floor": hq.varied("pal_floor", "#e6eaec", "#d8dfe2", rough=0.3),
        "iron": hq.pbr("pal_iron", "#4e4262", rough=0.3, metal=0.7),
        "brass": hq.pbr("pal_brass", "#e8c27e", rough=0.22, metal=1.0),
        "sheet": hq.pbr("pal_sheet", "#fbf4f1", rough=0.85, sheen=0.4),
        "blanket": polka("pal_bed_pink", "#fff1f5", "#f793b5"),
        "heart": hq.pbr("pal_heart", "#f7849f", rough=0.85, sheen=0.9),
        "tablet": hq.pbr("pal_tablet", "#f5f5f8", rough=0.25, coat=0.4),
        "screen": hq.pbr("pal_screen", "#0d1a2a", rough=0.1, emit="#7fcfff", emit_strength=2.2),
        "wood": hq.pbr("pal_wood_light", "#f3e4d6", rough=0.5),
        "shade": hq.pbr("pal_shade", "#fff3e2", rough=0.9, sheen=0.3),
        "pot": hq.pbr("pal_pot", "#f2a184", rough=0.7),
        "leaf": hq.pbr("pal_plant", "#7dbb88", rough=0.55, sheen=0.2),
        "rug_a": hq.pbr("pal_rug", "#d8c8c8", rough=0.95, sheen=0.6),
        "rug_b": hq.pbr("pal_rug_dark", "#bcc8d2", rough=0.95, sheen=0.6),
        "glass": hq.pbr("pal_glass", "#eef7ff", rough=0.04, transmission=1.0, ior=1.45),
        "frame": hq.pbr("pal_frame", "#fbf7f8", rough=0.35, coat=0.3),
        "fake_glass": fake_glass(),
        "marble": hq.varied("pal_marble", "#fbf6f4", "#efe4ea", rough=0.25),
        "isl_side": __import__("hq_scene").strata_mat("pal_island", ["#a8a49c", "#8f8b84", "#bdb7ae", "#7f7a74",
                                                                      "#9c968e"], scale=0.12, distortion=4.0),
        "isl_top": hq.pbr("pal_island_top", "#6fae5a", rough=0.8, sheen=0.3),
        "sea": hq.pbr("pal_cloud_sea", "#f4f9fc", rough=1.0, sheen=0.6, emit="#f0f8ff", emit_strength=0.1),
        "puff": hq.pbr("pal_cloud_puff", "#ffffff", rough=1.0, sheen=0.8, emit="#fff4f8", emit_strength=0.06),
        "road": hq.pbr("pal_road", "#ffffff", rough=0.35, emit="#ffffff", emit_strength=0.18),
        "line": hq.pbr("pal_line", "#ff86b0", rough=0.35, emit="#ff86b0", emit_strength=0.3),
        "book": [hq.pbr(f"pal_book_{i}", c, rough=0.6) for i, c in
                 enumerate(("#a9cdeb", "#f7d58c", "#c7b6e8", "#f2a9a0"))],
    }


# ---------------------------------------------------------------- helpers
def place_obj(o, along, lat, y, rot=0.0):
    gx, gz = at(along, lat)
    o.location = g2b(gx, y, gz)
    o.rotation_euler.z += rot
    return o


def place_g(o, gx, gz, y, rot=0.0):
    o.location = g2b(gx, y, gz)
    o.rotation_euler.z += rot
    return o


def parent_all(name, objs):
    root = hq.link(bpy.data.objects.new(name, None))
    for o in objs:
        o.parent = root
    return root


# ---------------------------------------------------------------- floor
def build_floor(M):
    bm = bmesh.new()
    layer = bm.faces.layers.float.new("plank")
    pw, gap = 0.15 * S, 0.05
    cx, cz = at(*DOME_AT)
    x0, x1 = cx - DOME_R, cx + DOME_R
    z = cz - DOME_R
    while z < cz + DOME_R:
        x = x0 - rng.uniform(0, 12)
        while x < x1:
            L = rng.uniform(9, 20)
            xa, xb = x, x + L - gap
            mid = ((xa + xb) / 2 - cx, z + pw / 2 - cz)
            if math.hypot(*mid) < DOME_R - 1:
                res = bmesh.ops.create_cube(bm, size=1.0)
                v_ = res["verts"]
                for v in v_:
                    gx = xa if v.co.x < 0 else xb
                    gy = FLOOR_Y - 0.3 if v.co.z < 0 else FLOOR_Y
                    gz = z if v.co.y < 0 else z + pw - gap
                    v.co = g2b(gx, gy, gz)
                val = rng.random()
                for f in {f for v in v_ for f in v.link_faces}:
                    f[layer] = val
            x += L
        z += pw
    o = hq.mesh_obj("floor", bm, [M["floor"]])
    hq.bevel(o, 0.06, 2)
    return o


# ---------------------------------------------------------------- bed
def build_bed(M):
    L, W = 2.1 * S, 1.7 * S
    base_top = 0.36 * S
    matt_h = 0.17 * S
    parts = []
    # Mattress: soft rounded block.
    parts.append(hq.rounded_box("mattress", (W - 0.4, L - 0.4, matt_h), Vector((0, 0, base_top + matt_h / 2)),
                                0.9, M["sheet"], 5))
    # Iron side rails and legs.
    for x in (-W / 2, W / 2):
        parts.append(hq.tube_curve("rail", [(x, -L / 2, base_top - 0.3), (x, L / 2, base_top - 0.3)], 0.28,
                                   M["iron"]))
    hy, fy = L / 2 + 0.15, -L / 2 - 0.15
    post_r = 0.034 * S
    head_h, foot_h = 1.22 * S, 0.78 * S
    for x in (-W / 2, W / 2):
        parts.append(hq.tube_curve("post", [(x, hy, 0), (x, hy, head_h)], post_r, M["iron"]))
        parts.append(hq.tube_curve("post", [(x, fy, 0), (x, fy, foot_h)], post_r, M["iron"]))
        for (y, h) in ((hy, head_h), (fy, foot_h)):
            bpy.ops.mesh.primitive_uv_sphere_add(radius=post_r * 1.9, location=(x, y, h + post_r * 1.6),
                                                 segments=24, ring_count=12)
            b = bpy.context.active_object
            b.data.materials.append(M["brass"])
            hq.smooth_shade(b)
            parts.append(b)
    # Headboard: arched top rail, lower rail, bars, two scrolls.
    arch = [(x, hy, 0.98 * S + 0.16 * S * math.sin(math.pi * (x + W / 2) / W)) for x in
            [-W / 2 + W * i / 12 for i in range(13)]]
    parts.append(hq.tube_curve("arch", arch, post_r * 0.7, M["iron"]))
    parts.append(hq.tube_curve("lowrail", [(-W / 2, hy, 0.6 * S), (W / 2, hy, 0.6 * S)], post_r * 0.6, M["iron"]))
    for i in range(1, 10):
        x = -W / 2 + W * i / 10
        top = 0.98 * S + 0.16 * S * math.sin(math.pi * (x + W / 2) / W)
        parts.append(hq.tube_curve("bar", [(x, hy, 0.6 * S), (x, hy, top)], post_r * 0.35, M["iron"]))
    for side in (-1, 1):
        cx, cz = side * W * 0.22, 0.83 * S
        spiral = []
        for k in range(40):
            t = k / 39 * 2.4 * math.pi
            r = 0.09 * S * (1 - k / 46)
            spiral.append((cx + side * r * math.cos(t), hy - 0.05, cz + r * math.sin(t)))
        parts.append(hq.tube_curve("scroll", spiral, post_r * 0.3, M["iron"], res=12))
    # Footboard: one rail and short bars.
    parts.append(hq.tube_curve("footrail", [(-W / 2, fy, 0.68 * S), (W / 2, fy, 0.68 * S)], post_r * 0.6, M["iron"]))
    for i in range(1, 8):
        x = -W / 2 + W * i / 8
        parts.append(hq.tube_curve("fbar", [(x, fy, base_top), (x, fy, 0.68 * S)], post_r * 0.32, M["iron"]))
    root = parent_all("bed", parts)
    mattress = parts[0]
    return root, mattress, (L, W, base_top + matt_h)


def build_blanket(M, mattress_top, L, W):
    bm = bmesh.new()
    nx, ny = 80, 60
    sx, sy = W + 9.0, L * 0.72
    verts = [[bm.verts.new((-sx / 2 + sx * i / nx, -L / 2 - 2.0 + sy * j / ny, mattress_top + 1.2))
              for i in range(nx + 1)] for j in range(ny + 1)]
    for j in range(ny):
        for i in range(nx):
            bm.faces.new((verts[j][i], verts[j][i + 1], verts[j + 1][i + 1], verts[j + 1][i]))
    # A few gentle lumps so the drape is not perfectly flat.
    for row in verts:
        for v in row:
            v.co.z += 0.9 * math.sin(v.co.x * 0.55 + v.co.y * 0.25) * math.cos(v.co.y * 0.4) \
                + 0.5 * math.sin(v.co.x * 1.3 - v.co.y * 0.9)
            # Gather the cloth a little toward the middle so it settles into soft folds.
            v.co.x *= 0.93
    o = hq.mesh_obj("blanket", bm, [M["blanket"]], smooth=True)
    cl = o.modifiers.new("cloth", "CLOTH")
    s = cl.settings
    s.quality = 6
    s.mass = 0.6
    s.tension_stiffness = 20
    s.compression_stiffness = 20
    s.shear_stiffness = 8
    s.bending_stiffness = 0.6
    s.air_damping = 1.0
    cl.collision_settings.distance_min = 0.12
    cl.collision_settings.use_self_collision = False
    return o


def build_heart_pillow(M):
    n = 56
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x, y + 2.5))
    sc = 0.52 * S / 34.0
    bm = bmesh.new()
    top = [bm.verts.new((x * sc, y * sc, 0.22)) for x, y in pts]
    bot = [bm.verts.new((x * sc, y * sc, -0.22)) for x, y in pts]
    bm.faces.new(top)
    bm.faces.new(list(reversed(bot)))
    for i in range(n):
        bm.faces.new((bot[i], bot[(i + 1) % n], top[(i + 1) % n], top[i]))
    o = hq.mesh_obj("heart", bm, [M["heart"]], smooth=True)
    rm = o.modifiers.new("remesh", "REMESH")
    rm.mode = "VOXEL"
    rm.voxel_size = 0.16
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier="remesh")
    cl = o.modifiers.new("cloth", "CLOTH")
    s = cl.settings
    s.quality = 6
    s.mass = 0.3
    s.use_pressure = True
    s.uniform_pressure_force = 9.0
    s.tension_stiffness = 12
    s.compression_stiffness = 12
    s.bending_stiffness = 0.2
    s.effector_weights.gravity = 0.0
    hq.run_cloth([o], 24)
    hq.smooth_shade(o)
    hq.subsurf(o, 1)
    # Origin at the bottom centre.
    me = o.data
    zs = [v.co.z for v in me.vertices]
    for v in me.vertices:
        v.co.z -= min(zs)
    return o


def build_tablet(M):
    body = hq.rounded_box("tablet", (0.25 * S, 0.18 * S, 0.012 * S), Vector((0, 0, 0.006 * S)), 0.12, M["tablet"], 4)
    bm = bmesh.new()
    w, h = 0.23 * S, 0.16 * S
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    for v in bm.verts:
        v.co = Vector((v.co.x * w, v.co.y * h, 0.012 * S + 0.02))
    scr = hq.mesh_obj("screen", bm, [M["screen"]])
    return parent_all("tablet_root", [body, scr])


def build_nightstand(M):
    w, d, h = 0.32 * S, 0.3 * S, 0.5 * S
    parts = [hq.rounded_box("ns_body", (w, d, h), Vector((0, 0, h / 2)), 0.25, M["wood"], 3)]
    parts.append(hq.rounded_box("ns_drawer", (w * 0.86, 0.15, h * 0.28), Vector((0, -d / 2 - 0.06, h * 0.7)),
                                0.06, M["wood"], 2))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.28, location=(0, -d / 2 - 0.3, h * 0.7))
    k = bpy.context.active_object
    k.data.materials.append(M["brass"])
    hq.smooth_shade(k)
    parts.append(k)
    # Small lamp: brass stem, fabric shade.
    parts.append(hq.tube_curve("lstem", [(0, 0, h), (0, 0, h + 0.28 * S)], 0.12, M["brass"]))
    bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.11 * S, radius2=0.07 * S, depth=0.13 * S,
                                    location=(0, 0, h + 0.3 * S), end_fill_type="NOTHING")
    sh = bpy.context.active_object
    sh.data.materials.append(M["shade"])
    sh.modifiers.new("solid", "SOLIDIFY").thickness = 0.08
    hq.smooth_shade(sh)
    parts.append(sh)
    return parent_all("nightstand", parts)


def build_books(M):
    parts, z = [], 0.0
    for i in range(4):
        w, d, t = rng.uniform(2.2, 2.8), rng.uniform(1.6, 2.0), rng.uniform(0.35, 0.55)
        b = hq.rounded_box(f"book{i}", (w, d, t), Vector((rng.uniform(-0.2, 0.2), rng.uniform(-0.2, 0.2), z + t / 2)),
                           0.06, M["book"][i % 4], 2)
        b.rotation_euler.z = rng.uniform(-0.3, 0.3)
        parts.append(b)
        z += t
    return parent_all("books", parts)


def build_plant(M):
    parts = []
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=0.12 * S, radius2=0.16 * S, depth=0.26 * S,
                                    location=(0, 0, 0.13 * S))
    pot = bpy.context.active_object
    pot.data.materials.append(M["pot"])
    hq.bevel(pot, 0.12, 3)
    hq.smooth_shade(pot)
    parts.append(pot)
    for k in range(11):
        ang = 2 * math.pi * k / 11 + rng.uniform(-0.2, 0.2)
        lean = rng.uniform(0.25, 0.75)
        length = rng.uniform(0.42, 0.62) * S
        width = length * 0.28
        bm = bmesh.new()
        prof = []
        seg = 10
        for i in range(seg + 1):
            t = i / seg
            half = width * math.sin(math.pi * t) ** 0.8 / 2
            bend = lean * t * t * length * 0.6
            zc = t * length * (1 - lean * 0.35 * t)
            prof.append((half, bend, zc))
        left = [bm.verts.new((-hw, b, z)) for hw, b, z in prof]
        right = [bm.verts.new((hw, b, z)) for hw, b, z in prof]
        mid = [bm.verts.new((0, b, z + 0.06 * width)) for hw, b, z in prof]
        for i in range(seg):
            bm.faces.new((left[i], mid[i], mid[i + 1], left[i + 1]))
            bm.faces.new((mid[i], right[i], right[i + 1], mid[i + 1]))
        leaf = hq.mesh_obj("leaf", bm, [M["leaf"]], smooth=True)
        leaf.modifiers.new("solid", "SOLIDIFY").thickness = 0.06
        hq.subsurf(leaf, 1)
        leaf.location = (0, 0, 0.24 * S)
        leaf.rotation_euler = (0, 0, ang)
        parts.append(leaf)
    return parent_all("plant", parts)


def build_rug(M):
    parts = []
    r = 0.85
    k = 0
    while r < 9.2:
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.42, major_segments=96, minor_segments=10,
                                         location=(0, 0, 0.18))
        t = bpy.context.active_object
        t.scale.z = 0.45
        t.data.materials.append(M["rug_a"] if k % 2 == 0 else M["rug_b"])
        hq.smooth_shade(t)
        parts.append(t)
        r += 0.78
        k += 1
    return parent_all("rug", parts)


def build_lamp(M, cord):
    r = 0.15 * S
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(0, 0, r), segments=48, ring_count=24)
    g = bpy.context.active_object
    g.data.materials.append(M["glass"])
    hq.smooth_shade(g)
    parts = [g]
    bpy.ops.mesh.primitive_cylinder_add(radius=0.42, depth=0.6, location=(0, 0, 2 * r + 0.1))
    c = bpy.context.active_object
    c.data.materials.append(M["brass"])
    hq.bevel(c, 0.08, 2)
    hq.smooth_shade(c)
    parts.append(c)
    parts.append(hq.tube_curve("cord", [(0, 0, 2 * r + 0.3), (0, 0, 2 * r + cord)], 0.07, M["brass"]))
    return parent_all("lamp", parts)


def build_dome(M):
    """Geodesic glass dome. The camera-side half is cut away (the game hides it); the far half stands
    behind the room as a white lattice with faint glass panes catching the sky."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=DOME_R)
    ax, az = at(1.0, 0.0)
    adir = g2b(ax, 0.0, az).normalized()
    kill = [v for v in bm.verts if v.co.z < -DOME_R * 0.12 or v.co.dot(adir) < -DOME_R * 0.1]
    bmesh.ops.delete(bm, geom=kill, context="VERTS")
    for v in bm.verts:
        if v.co.z < 0:
            v.co.z = 0.0
    panes_bm = bm.copy()
    d = hq.mesh_obj("dome_frame", bm, [M["frame"]])
    wf = d.modifiers.new("wire", "WIREFRAME")
    wf.thickness = 0.5
    wf.use_even_offset = True
    panes = hq.mesh_obj("dome_glass", panes_bm, [M["fake_glass"]], smooth=True)
    panes.visible_shadow = False
    # Gold finial on top.
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1.6, location=(0, 0, DOME_R + 1.2))
    fin = bpy.context.active_object
    fin.data.materials.append(M["brass"])
    hq.smooth_shade(fin)
    for o in (panes, fin):
        o.parent = d
    return d


def fake_glass():
    """Thin glass without refraction noise: mostly transparent, a Fresnel-weighted sky reflection."""
    m = bpy.data.materials.new("pal_fake_glass")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    tr.inputs["Color"].default_value = lp.hex_rgba("#f4fbff")
    gl = nt.nodes.new("ShaderNodeBsdfGlossy")
    gl.inputs["Roughness"].default_value = 0.05
    gl.inputs["Color"].default_value = lp.hex_rgba("#ffffff")
    fr = nt.nodes.new("ShaderNodeLayerWeight")
    fr.inputs["Blend"].default_value = 0.35
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = 0.06
    mr.inputs["To Max"].default_value = 0.55
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(fr.outputs["Fresnel"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(gl.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def island(name, center_g, top_y, R, depth, side, top, rng2, voxel=None):
    """Floating island: an inverted, lumpy cone of layered rock with a flat top."""
    bm = bmesh.new()
    n_ring, layers = 40, 9
    rings = []
    for k in range(layers + 1):
        t = k / layers
        y = top_y - depth * t
        r = R * (1.0 - t) ** 0.8 * rng2.uniform(0.85, 1.08) + 0.6
        ring = []
        for i in range(n_ring):
            a = math.tau * i / n_ring
            rr = r * (1 + 0.08 * math.sin(3 * a + k) + rng2.uniform(-0.05, 0.05))
            ring.append(bm.verts.new(g2b(center_g[0] + math.cos(a) * rr, y, center_g[1] + math.sin(a) * rr)))
        rings.append(ring)
    for a_, b_ in zip(rings, rings[1:]):
        for i in range(n_ring):
            j = (i + 1) % n_ring
            bm.faces.new((a_[i], a_[j], b_[j], b_[i]))
    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = hq.mesh_obj(name, bm, [side, top])
    import hq_scene as sc
    sc.roughen(o, voxel=voxel or max(0.5, R / 22), strength=R * 0.07, noise_scale=R * 0.35,
               keep_above=top_y - 0.6)
    return o


def build_plinth(M):
    """The bedroom floor sits on a white marble drum with a gold rail, over a floating island."""
    cx, cz = at(*DOME_AT)
    c = g2b(cx, 0, cz)
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=DOME_R + 0.8, depth=3.6,
                                        location=(c.x, c.y, FLOOR_Y - 0.35 - 1.8))
    drum = bpy.context.active_object
    drum.data.materials.append(M["marble"])
    hq.bevel(drum, 0.25, 3)
    bpy.ops.mesh.primitive_torus_add(major_radius=DOME_R + 0.5, minor_radius=0.45, major_segments=160,
                                     minor_segments=12, location=(c.x, c.y, FLOOR_Y + 0.1))
    rail = bpy.context.active_object
    rail.data.materials.append(M["brass"])
    hq.smooth_shade(rail)
    bpy.ops.mesh.primitive_torus_add(major_radius=DOME_R + 0.85, minor_radius=0.3, major_segments=160,
                                     minor_segments=10, location=(c.x, c.y, FLOOR_Y - 2.6))
    band = bpy.context.active_object
    band.data.materials.append(M["brass"])
    hq.smooth_shade(band)
    isl = island("main_island", (cx, cz), FLOOR_Y - 3.9, DOME_R - 1.0, 66.0, M["isl_side"], M["isl_top"],
                 random.Random(5), voxel=1.3)
    return isl


def build_world(M):
    """Cloud sea far below, drifting volumetric clouds, small floating islands with pastel trees."""
    import hq_scene as sc
    r2 = random.Random(8)
    cx, cz = at(*DOME_AT)
    sea = sc.ground("cloud_sea", M["sea"], (cx, cz), 900, -120.0, amp=5.0, freq=0.03, res=160, seed=3)
    for _ in range(60):
        a, rr = r2.uniform(0, math.tau), r2.uniform(40, 330)
        gx, gz = cx + math.cos(a) * rr, cz + math.sin(a) * rr
        sc.cumulus(r2, g2b(gx, -118 + r2.uniform(-4, 6), gz), r2.uniform(14, 34), M["puff"], n=12)
    vm = sc.vol_cloud_mat("pal_cloud_volume", emission=0.45, density=1.2, scale=0.12,
                          color=lp.hex_rgba("#fff4fa"))
    for da, dl, y, s in ((-20, -70, -40, 14), (10, 75, -55, 16), (80, -85, -30, 12), (-45, 40, -70, 18),
                         (120, 70, -45, 13), (40, -120, -75, 18), (-60, -20, -85, 16)):
        gx, gz = at(DOME_AT[0] + da, DOME_AT[1] + dl)
        sc.vol_cloud(r2, g2b(gx, y, gz), s, vm, flat=0.45)
    # Little islands around the big one, each carrying a pastel tree and shrubs.
    leaves = [sc.leaf_mat("pal_tree_pink", "#4f8f3a", "#6fae4a"), sc.leaf_mat("pal_tree_mint", "#3f7a34", "#5f9a44"),
              sc.leaf_mat("pal_tree_lilac", "#f4f0ec", "#e8e2dc")]
    bark = hq.pbr("pal_bark_pale", "#a98a86", rough=0.8)
    for da, dl, top, R in ((-40, -62, -14, 10), (30, -78, -22, 12), (85, -58, -10, 9), (-10, 70, -20, 11),
                           (60, 80, -12, 10), (110, 40, -26, 12), (-55, 48, -34, 9), (-70, -25, -48, 8)):
        gx, gz = at(DOME_AT[0] + da, DOME_AT[1] + dl)
        island("islet", (gx, gz), top, R, R * 2.6, M["isl_side"], M["isl_top"], r2)
        leaf = r2.choice(leaves)
        sc.big_tree("islet_tree", (gx, gz), top - 0.2, R * r2.uniform(1.2, 1.6), bark, leaf, r2,
                    spread=1.1, clumps=60)
        for _ in range(r2.randint(3, 6)):
            a, rr = r2.uniform(0, math.tau), R * 0.7 * math.sqrt(r2.random())
            sc.bush("islet_bush", g2b(gx + math.cos(a) * rr, top + 0.3, gz + math.sin(a) * rr),
                    r2.uniform(1.0, 2.2), r2.choice(leaves), r2)
    # Ring of planters with small trees around the room, just inside the rail.
    pts = [(0.0, 0.0)]
    for i, L in enumerate(SEGMENTS):
        x, z = pts[-1]
        pts.append((x + L, z) if i % 2 == 0 else (x, z + L))
    for k in range(22):
        a = math.tau * k / 22 + 0.07
        gx, gz = cx + math.cos(a) * (DOME_R - 4.0), cz + math.sin(a) * (DOME_R - 4.0)
        if sc.dist_to_path(pts, gx, gz) < 5.0 or math.hypot(gx - 4.0, gz + 5.35) < 15.0:
            continue
        bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1.9, depth=2.2,
                                            location=tuple(g2b(gx, FLOOR_Y + 1.1, gz)))
        pot = bpy.context.active_object
        pot.data.materials.append(M["marble"])
        hq.bevel(pot, 0.2, 3)
        sc.bush("planter", g2b(gx, FLOOR_Y + 3.4, gz), r2.uniform(2.0, 2.8), leaves[k % 3], r2)
    return sea


def make_night(M, dome):
    """Night: moonlight, the two pendant globes lit, glow-in-the-dark stars stuck on the dome glass,
    the cloud sea a deep moonlit blue."""
    w = bpy.context.scene.world
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lp.hex_rgba("#130f26")
    bg.inputs["Strength"].default_value = 0.45
    sun = bpy.data.objects["sun"]
    sun.data.energy = 0.9
    sun.data.color = lp.hex_rgba("#b4c8ff")[:3]
    for name, col in (("pal_cloud_sea", "#1c1a38"), ("pal_cloud_puff", "#2a2848")):
        m = bpy.data.materials[name]
        b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        b.inputs["Base Color"].default_value = lp.hex_rgba(col)
        b.inputs["Emission Color"].default_value = lp.hex_rgba("#241f44")
    bulb = hq.pbr("pal_bulb", "#fff3dc", emit="#ffcf8a", emit_strength=18.0)
    for gx, gz, y in ((22.0, -6.0, 5.0), (26.0, 40.0, 6.0)):
        c = g2b(gx, y + 0.15 * S, gz)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.45, location=c)
        bpy.context.active_object.data.materials.append(bulb)
        ld = bpy.data.lights.new("globe", "POINT")
        ld.energy = 2500.0
        ld.color = lp.hex_rgba("#ffcf8a")[:3]
        ld.shadow_soft_size = 0.5
        hq.link(bpy.data.objects.new("globe", ld)).location = c
    glass = next(o for o in dome.children if o.name.startswith("dome_glass"))
    star_m = hq.pbr("pal_glow_star", "#f6ffd0", emit="#eaffb0", emit_strength=1.5)
    bm = bmesh.new()
    r2 = random.Random(31)
    polys = list(glass.data.polygons)
    for p in r2.sample(polys, min(150, len(polys))):
        n = p.normal.normalized()
        c = dome.matrix_world @ (p.center - n * 0.35)
        size = r2.uniform(0.7, 1.5)
        q = n.to_track_quat("Z", "Y")
        ring = []
        for k in range(10):
            a = k / 10 * math.tau + r2.uniform(0, 0.2)
            rr = size if k % 2 == 0 else size * 0.45
            ring.append(bm.verts.new(c + q @ Vector((math.cos(a) * rr, math.sin(a) * rr, 0.0))))
        bm.faces.new(ring)
    o = hq.mesh_obj("glow_stars", bm, [star_m])
    o.visible_shadow = False


def build_road_line(M):
    pts = [(0.0, 0.0)]
    for i, L in enumerate(SEGMENTS):
        x, z = pts[-1]
        pts.append((x + L, z) if i % 2 == 0 else (x, z + L))

    def point_at(s):
        for a, b in zip(pts, pts[1:]):
            L = abs(b[0] - a[0]) + abs(b[1] - a[1])
            if s <= L:
                t = s / L
                return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
            s -= L
        return pts[-1]

    def slab(name, rects, y0, y1, mat, bev):
        """Union of boxes (exact boolean), then bevel, so corners have no overlapping faces."""
        coll = bpy.data.collections.new(name + "_parts")
        bpy.context.scene.collection.children.link(coll)
        objs = []
        for k, (x0, x1, z0, z1) in enumerate(rects):
            bm = bmesh.new()
            res = bmesh.ops.create_cube(bm, size=1.0)
            for v in res["verts"]:
                v.co = g2b(x0 if v.co.x < 0 else x1, y0 if v.co.z < 0 else y1, z0 if v.co.y < 0 else z1)
            me = bpy.data.meshes.new(f"{name}{k}")
            bm.to_mesh(me)
            bm.free()
            o = bpy.data.objects.new(f"{name}{k}", me)
            coll.objects.link(o)
            objs.append(o)
        base = objs[0]
        coll.objects.unlink(base)
        bpy.context.scene.collection.objects.link(base)
        bo = base.modifiers.new("union", "BOOLEAN")
        bo.operation = "UNION"
        bo.operand_type = "COLLECTION"
        bo.collection = coll
        bo.solver = "EXACT"
        bpy.context.view_layer.objects.active = base
        bpy.ops.object.modifier_apply(modifier="union")
        for o in objs[1:]:
            bpy.data.objects.remove(o)
        bpy.data.collections.remove(coll)
        bm = bmesh.new()
        bm.from_mesh(base.data)
        bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts, edges=bm.edges)
        bm.to_mesh(base.data)
        bm.free()
        base.name = name
        base.data.materials.clear()
        base.data.materials.append(mat)
        hq.bevel(base, bev, 3)
        return base

    road = []
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        road.append((x0 - 1.0, x1 + 1.0, z0 - 1.0, z1 + 1.0))
    slab("road", road, -0.35, 0.0, M["road"], 0.06)
    line, walked = [], 0.0
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if walked >= HEAD_AT:
            break
        e = b if walked + L <= HEAD_AT else point_at(HEAD_AT)
        x0, x1 = sorted((a[0], e[0]))
        z0, z1 = sorted((a[1], e[1]))
        line.append((x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5))
        walked += L
    slab("line", line, 0.0, 1.0, M["line"], 0.07)
    hx, hz = point_at(HEAD_AT)
    return g2b(hx, 0.5, hz)


# ---------------------------------------------------------------- light
def light():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("morning")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lp.hex_rgba("#d9f0fa")
    bg.inputs["Strength"].default_value = 1.2
    sd = bpy.data.lights.new("sun", "SUN")
    sd.energy = 3.8
    sd.color = lp.hex_rgba("#fff0e2")[:3]
    sd.angle = math.radians(4.0)
    sun = hq.link(bpy.data.objects.new("sun", sd))
    # Low morning sun from the lower left of the screen: shadows stretch up and to the right.
    horiz = Vector((0.0, 0.0, 0.0))
    ax, az = at(0.55, 0.85)
    d = g2b(ax, 0.0, az).normalized()
    elev = math.radians(30)
    direction = Vector((d.x * math.cos(elev), d.y * math.cos(elev), -math.sin(elev)))
    sun.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    del horiz


# ---------------------------------------------------------------- main
def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    bpy.context.scene.cycles.volume_bounces = 1
    bpy.context.scene.cycles.volume_step_rate = 4.0
    M = materials()

    build_floor(M)
    bed, mattress, (L, W, mtop) = build_bed(M)
    col = mattress.modifiers.new("collision", "COLLISION")
    col.settings.thickness_outer = 0.12
    blanket = build_blanket(M, mtop, L, W)
    hq.run_cloth([blanket], 70)
    blanket.modifiers.new("solid", "SOLIDIFY").thickness = 0.22
    hq.subsurf(blanket, 1)
    blanket.parent = bed
    mattress.modifiers.remove(mattress.modifiers["collision"])
    # Bed along game X, head toward the upper left, so the headboard faces the camera at 45 degrees.
    # The line starts near the bed's long side and leaves over that side, never crossing the headboard.
    place_g(bed, 4.0, -5.35, FLOOR_Y, -math.pi / 2)

    heart = build_heart_pillow(M)
    pillows = [heart]
    for _ in range(3):
        c = heart.copy()
        hq.link(c)
        pillows.append(c)
    top_y = FLOOR_Y + mtop
    for k, (gz, rx) in enumerate(((-11.0, -0.1), (-5.4, 0.05), (0.2, 0.12))):
        p = pillows[k]
        p.rotation_euler = (0.95, 0, 0)
        place_g(p, 12.6, gz, top_y + 0.2, -math.pi / 2 + rx)
    p = pillows[3]
    p.rotation_euler = (0.08, 0.05, 0)
    place_g(p, 1.5, -6.5, top_y + 0.5, -3 * math.pi / 4 + 0.2)

    tab = build_tablet(M)
    place_g(tab, -2.0, 0.0, top_y + 0.15, 0.1)
    place_g(build_nightstand(M), 19.5, 6.0, FLOOR_Y, -math.pi / 2)
    place_g(build_books(M), -7.0, 9.5, FLOOR_Y, 0.4)
    place_g(build_plant(M), 31.0, 12.0, FLOOR_Y)
    place_g(build_rug(M), 27.0, 25.0, FLOOR_Y)
    dcx, dcz = at(*DOME_AT)
    for gx, gz, y in ((22.0, -6.0, 5.0), (26.0, 40.0, 6.0)):
        # The cord climbs to the dome lattice above the lamp.
        h = math.sqrt(max(DOME_R ** 2 - (gx - dcx) ** 2 - (gz - dcz) ** 2, 1.0)) + FLOOR_Y
        place_g(build_lamp(M, h - y - 0.4 * S), gx, gz, y)
    dome = build_dome(M)
    dx, dz = at(*DOME_AT)
    dome.location = g2b(dx, FLOOR_Y, dz)
    build_plinth(M)
    build_world(M)
    import hq_scene as sc
    sc.height_fog("#14112a" if NIGHT else "#dcecf2", FLOOR_Y - 30, -125.0, max_f=0.5 if NIGHT else 0.3)
    target = build_road_line(M)
    build_motes(M)
    light()
    look, tag = DREAMY, "wake"
    if NIGHT:
        make_night(M, dome)
        look, tag = NIGHT_LOOK, "wakenight"

    out_dir = os.environ.get("HQ_BLEND_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"))
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, f"hq_{tag}.blend"))
    only = os.environ.get("HQ_ONLY", "")
    if only in ("", "portrait"):
        hq.render(os.path.join(lp.PREVIEWS_DIR, f"hq_{tag}_portrait.png"), target, 34.0, 1080, 1920, look)
    if only in ("", "landscape"):
        hq.render(os.path.join(lp.PREVIEWS_DIR, f"hq_{tag}_landscape.png"), target, 36.0, 1920, 1080, look)
    if only in ("", "wide"):
        wx, wz = at(DOME_AT[0] - 2.0, -4.0)
        hq.render(os.path.join(lp.PREVIEWS_DIR, f"hq_{tag}_wide.png"), g2b(wx, -12.0, wz), 165.0, 1920, 1080, look)


main()
