"""Final drop, memory 2 (bars 77-80), high quality: the park, at a child's scale.

The road crosses a vast sandbox: sand dunes with a child's shoe prints, sandcastles as big as
houses, a red bucket and a blue spade, a striped beach ball. The painted timber frame of the
sandbox runs off in four colours; outside it a lawn of grass blades taller than the line, with
dandelion clocks like trees, and a swing set towering over everything.

blender -b -P hq_park.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES, HQ_GRASS)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
H = math.sqrt(0.5)
GRASS = int(os.environ.get("HQ_GRASS", "150000"))
BOX_HALF = 72.0
WALL_W, WALL_TOP = 5.0, 4.5
LAWN_Y = -4.5

LOOK = {
    "bloom": 0.6, "bloom_threshold": 0.85, "bloom_tint": (1.0, 0.95, 0.88),
    "haze": "#eaf6ff", "haze_from": 0.42, "haze_max": 0.18,
    "shadow_tint": (0.86, 0.9, 1.0), "vignette": 0.08, "saturation": 1.35,
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def sand_mat():
    m = hq.pbr("pal_sand", "#f3d8a4", rough=0.95)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    big = nt.nodes.new("ShaderNodeTexNoise")
    big.inputs["Scale"].default_value = 0.04
    nt.links.new(geo.outputs["Position"], big.inputs["Vector"])
    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 6.0
    fine.inputs["Detail"].default_value = 8.0
    nt.links.new(geo.outputs["Position"], fine.inputs["Vector"])
    col = nt.nodes.new("ShaderNodeMix")
    col.data_type = "RGBA"
    col.inputs["A"].default_value = lp.hex_rgba("#e9c88e")
    col.inputs["B"].default_value = lp.hex_rgba("#f8e2b4")
    nt.links.new(big.outputs["Fac"], col.inputs["Factor"])
    sp = nt.nodes.new("ShaderNodeMix")
    sp.data_type = "RGBA"
    sp.blend_type = "OVERLAY"
    sp.inputs["Factor"].default_value = 0.35
    nt.links.new(col.outputs["Result"], sp.inputs["A"])
    nt.links.new(fine.outputs["Fac"], sp.inputs["B"])
    nt.links.new(sp.outputs["Result"], bsdf.inputs["Base Color"])
    # Wind ripples plus grain.
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = 0.35
    wave.inputs["Distortion"].default_value = 6.0
    nt.links.new(geo.outputs["Position"], wave.inputs["Vector"])
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(wave.outputs["Fac"], add.inputs[0])
    nt.links.new(fine.outputs["Fac"], add.inputs[1])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.35
    nt.links.new(add.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def shoe_depth(px, pz, cx, cz, ang, L):
    """Depth (0..1) of a child's shoe print: heel and forefoot ellipses joined by an arch."""
    ca, sa = math.cos(ang), math.sin(ang)
    u = ((px - cx) * ca + (pz - cz) * sa) / L
    v = (-(px - cx) * sa + (pz - cz) * ca) / L
    heel = (u + 0.3) ** 2 / 0.04 + v * v / 0.025
    fore = (u - 0.18) ** 2 / 0.075 + (v - 0.03) ** 2 / 0.045
    arch = 1.0 if (-0.3 < u < 0.15 and abs(v - 0.0) < 0.11) else 9.0
    k = min(heel, fore, arch)
    if k >= 1.0:
        return 0.0, 0.0
    tread = 0.5 + 0.5 * math.cos(u * L * 1.6)
    return (1 - k ** 3), tread


def sandbox(M, pts, head):
    cx, cz = rel(head, 22.0, -3.0)
    g = sc.ground("sand", M["sand"], (cx, cz), BOX_HALF * 2, 0.0, amp=0.0, res=240)
    prints = [(*rel(head, 12.0, 17.0), 0.9, 26.0), (*rel(head, 42.0, -19.0), 0.7, 26.0)]
    rnd = random.Random(4)
    ph = [rnd.uniform(0, 6.28) for _ in range(4)]
    for v in g.data.vertices:
        gx, gz = v.co.x, -v.co.y
        d = sc.dist_to_path(pts, gx, gz)
        dune = (1.6 * math.sin(gx * 0.05 + ph[0]) * math.cos(gz * 0.045 + ph[1])
                + 0.7 * math.sin(gx * 0.11 + gz * 0.07 + ph[2]))
        dune = dune * min(1.0, max(0.0, (d - 3.0) / 10.0)) - 0.35
        for px, pz, ang, L in prints:
            dep, tread = shoe_depth(gx, gz, px, pz, ang, L)
            dune -= dep * (1.4 + 0.25 * tread)
        v.co.z = dune
    g.data.update()
    # Painted timber frame, one colour per side.
    x0, x1, z0, z1 = cx - BOX_HALF, cx + BOX_HALF, cz - BOX_HALF, cz + BOX_HALF
    sides = [((x0 - WALL_W, x1 + WALL_W, z0 - WALL_W, z0), M["paint"][0]),
             ((x0 - WALL_W, x1 + WALL_W, z1, z1 + WALL_W), M["paint"][1]),
             ((x0 - WALL_W, x0, z0, z1), M["paint"][2]),
             ((x1, x1 + WALL_W, z0, z1), M["paint"][3])]
    for (a, b, c, d), mat in sides:
        sx, sz = (a + b) / 2, (c + d) / 2
        hq.rounded_box("frame", (b - a, d - c, WALL_TOP - LAWN_Y + 1), g2b(sx, (WALL_TOP + LAWN_Y - 1) / 2, sz),
                       0.5, mat)
    return (cx, cz), g


def lathe(name, profile, mat, segs=64, cap_bottom=True):
    """Surface of revolution about Z from (r, z) pairs."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(t), r * math.sin(t), z))
                      for t in (i / segs * math.tau for i in range(segs))])
    for ra, rb in zip(rings, rings[1:]):
        for i in range(segs):
            j = (i + 1) % segs
            bm.faces.new((ra[i], ra[j], rb[j], rb[i]))
    if cap_bottom:
        bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return hq.mesh_obj(name, bm, [mat], smooth=True)


def sandcastle(M, base, s, rng):
    """Bucket-moulded towers: a big keep, four corner towers with crenellations, a paper flag."""
    parts = []

    def tower(x, y, r, h, z0=0.0):
        prof = [(r * 1.18, z0), (r * 1.1, z0 + h * 0.08), (r, z0 + h * 0.92), (r * 1.06, z0 + h)]
        t = lathe("castle", prof, M["sand_wet"])
        t.location = (x, y, 0)
        parts.append(t)
        top = z0 + h
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r * 1.06, depth=0.01, location=(x, y, top))
        cap = bpy.context.active_object
        cap.data.materials.append(M["sand_wet"])
        parts.append(cap)
        n = max(6, int(r * 3))
        for k in range(n):
            a = k / n * math.tau
            c = hq.rounded_box("merlon", (r * 0.45, r * 0.3, r * 0.35),
                               Vector((x + math.cos(a) * r * 0.9, y + math.sin(a) * r * 0.9, top + r * 0.17)),
                               0.08 * r, M["sand_wet"])
            c.rotation_euler = (0, 0, a)
            parts.append(c)
        return top

    keep_top = tower(0, 0, 4.2 * s, 7.5 * s)
    tower(0, 0, 2.6 * s, 4.5 * s, keep_top - 0.2)
    for sx in (-1, 1):
        for sy in (-1, 1):
            tower(sx * 6.5 * s, sy * 6.5 * s, 2.2 * s, 5.0 * s)
    for (ax, ay), (bx, by) in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))):
        mx, my = (ax + bx) * 3.25 * s, (ay + by) * 3.25 * s
        L = 13 * s if ax != bx else 13 * s
        w = hq.rounded_box("wall", (L if ay == by else 1.6 * s, L if ax == bx else 1.6 * s, 3.2 * s),
                           Vector((mx, my, 1.6 * s)), 0.3 * s, M["sand_wet"])
        parts.append(w)
    pole = hq.tube_curve("flagpole", [(0, 0, keep_top + 4.0 * s), (0, 0, keep_top + 9.0 * s)], 0.12 * s, M["stick"])
    parts.append(pole)
    flag = hq.rounded_box("flag", (0.05, 2.6 * s, 1.6 * s), Vector((0, 1.3 * s, keep_top + 8.0 * s)), 0.02,
                          rng.choice(M["paint"]))
    parts.append(flag)
    root = hq.link(bpy.data.objects.new("sandcastle", None))
    for p in parts:
        p.parent = root
    root.location = base
    root.rotation_euler = (0, 0, rng.uniform(0, 1.5))
    return root


def bucket(M, base, s, rot):
    prof = [(3.6 * s, 0.0), (3.7 * s, 0.4 * s), (4.8 * s, 9.0 * s), (5.2 * s, 9.3 * s), (5.2 * s, 9.9 * s)]
    b = lathe("bucket", prof, M["red_plastic"], cap_bottom=True)
    so = b.modifiers.new("thick", "SOLIDIFY")
    so.thickness = 0.35 * s
    handle = hq.tube_curve("handle", [(-5.0 * s, 0, 8.5 * s), (-4.0 * s, 0, 13.5 * s), (0, 0, 15.5 * s),
                                      (4.0 * s, 0, 13.5 * s), (5.0 * s, 0, 8.5 * s)], 0.25 * s, M["yellow_plastic"])
    handle.parent = b
    b.location = base
    b.rotation_euler = (0, 0, rot)
    return b


def spade(M, base, s, rot):
    parts = [hq.tube_curve("spade_handle", [(-14 * s, 0, 0.6 * s), (0, 0, 0.6 * s)], 0.55 * s, M["blue_plastic"])]
    grip = hq.rounded_box("spade_grip", (1.0 * s, 3.4 * s, 1.0 * s), Vector((-14.5 * s, 0, 0.6 * s)), 0.4 * s,
                          M["blue_plastic"])
    blade = hq.rounded_box("spade_blade", (6.5 * s, 5.0 * s, 0.35 * s), Vector((3.2 * s, 0, 0.45 * s)), 0.15 * s,
                           M["blue_plastic"])
    sd = blade.modifiers.new("curl", "SIMPLE_DEFORM")
    sd.deform_method = "BEND"
    sd.deform_axis = "X"
    sd.angle = math.radians(40)
    parts += [grip, blade]
    root = hq.link(bpy.data.objects.new("spade", None))
    for p in parts:
        p.parent = root
    root.location = base
    root.rotation_euler = (0, 0, rot)
    return root


def beach_ball(M, center, r):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=center, segments=64, ring_count=32)
    b = bpy.context.active_object
    b.data.materials.append(M["ball"])
    hq.smooth_shade(b)
    b.rotation_euler = (0.5, 0.3, 0.2)
    return b


def ball_mat():
    m = hq.pbr("pal_ball", "#ffffff", rough=0.25, coat=0.6)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    ang = nt.nodes.new("ShaderNodeMath")
    ang.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Y"], ang.inputs[0])
    nt.links.new(sep.outputs["X"], ang.inputs[1])
    norm = nt.nodes.new("ShaderNodeMapRange")
    norm.inputs["From Min"].default_value = -math.pi
    norm.inputs["From Max"].default_value = math.pi
    nt.links.new(ang.outputs[0], norm.inputs["Value"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    cols = ["#ff5a5f", "#ffffff", "#ffc93c", "#ffffff", "#3fa7f5", "#ffffff"]
    els = ramp.color_ramp.elements
    while len(els) < len(cols):
        els.new(0.5)
    for i, c in enumerate(cols):
        els[i].position = i / len(cols)
        els[i].color = lp.hex_rgba(c)
    nt.links.new(norm.outputs[0], ramp.inputs["Fac"])
    # White caps at the poles.
    cap = nt.nodes.new("ShaderNodeMath")
    cap.operation = "ABSOLUTE"
    nt.links.new(sep.outputs["Z"], cap.inputs[0])
    capr = nt.nodes.new("ShaderNodeMapRange")
    capr.inputs["From Min"].default_value = 0.9
    capr.inputs["From Max"].default_value = 0.91
    nt.links.new(cap.outputs[0], capr.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["B"].default_value = lp.hex_rgba("#ffffff")
    nt.links.new(capr.outputs[0], mix.inputs["Factor"])
    nt.links.new(ramp.outputs["Color"], mix.inputs["A"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    return m


def dandelion(M, base, h, rng, puff=True):
    """A stem with either a seed clock (white pappus radiating from a head) or a yellow flower."""
    bx, by, bz = base
    lean = (rng.uniform(-0.12, 0.12) * h, rng.uniform(-0.12, 0.12) * h)
    top = (bx + lean[0], by + lean[1], bz + h)
    hq.tube_curve("stem", [(bx, by, bz), (bx + lean[0] * 0.3, by + lean[1] * 0.3, bz + h * 0.5), top],
                  0.08 * h ** 0.5, M["stem"])
    if puff:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.07 * h, location=top)
        head = bpy.context.active_object
        head.data.materials.append(M["seed"])
        mod = sc.scatter(head, M["pappus_card"], 700, 0.16 * h, size_random=0.15, tilt=0.05, seed=rng.randrange(99))
        mod.particle_system.settings.rotation_mode = "NOR"
        mod.particle_system.settings.emit_from = "FACE"
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.09 * h, location=top)
        f = bpy.context.active_object
        f.scale = (1, 1, 0.45)
        f.data.materials.append(M["dandelion"])
        sc.leafy(f, sc.leaf_card(M["dandelion"], 0.25), 260, 0.06 * h)


def star_mould(M, base, r, rot, mat=None):
    bm = bmesh.new()
    pts = []
    for k in range(10):
        a = k / 10 * math.tau
        rr = r if k % 2 == 0 else r * 0.48
        pts.append(bm.verts.new((math.cos(a) * rr, math.sin(a) * rr, 0.0)))
    f = bm.faces.new(pts)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in ext["geom"]:
        if isinstance(v, bmesh.types.BMVert):
            v.co.z = 0.55 * r
            v.co.x *= 0.9
            v.co.y *= 0.9
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = hq.mesh_obj("star", bm, [mat or M["sand_wet"]])
    hq.bevel(o, 0.12 * r, 3)
    o.location = base
    o.rotation_euler = (0, 0, rot)
    return o


def swing_set(M, pts, head):
    """Two A-frames and a top bar along the along-axis, right of the road; two swings."""
    da0, da1, dl, Hh, spread = 20.0, 78.0, 40.0, 52.0, 16.0
    tops = []
    for da in (da0, da1):
        tx, tz = rel(head, da, dl)
        tops.append(g2b(tx, Hh, tz))
        for s in (-1, 1):
            fx, fz = rel(head, da, dl + s * spread)
            hq.tube_curve("swing_leg", [tuple(g2b(fx, LAWN_Y, fz)), tuple(g2b(tx, Hh, tz))], 1.1, M["steel"])
    hq.tube_curve("swing_bar", [tuple(tops[0]), tuple(tops[1])], 1.3, M["steel"])
    for k, da in enumerate((da0 + 18, da1 - 18)):
        for side in (-1, 1):
            ax, az = rel(head, da + side * 4.5, dl)
            hq.tube_curve("chain", [tuple(g2b(ax, Hh, az)), tuple(g2b(ax, 7.0, az))], 0.22, M["chain"])
        sx, sz = rel(head, da, dl)
        seat = hq.rounded_box("seat", (12.0, 5.0, 0.8), g2b(sx, 6.8, sz), 0.35, M["paint"][k])
        seat.rotation_euler = (0, 0, math.radians(-45))


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(77)
    M = {
        "sand": sand_mat(),
        "sand_wet": sc.stone_mat("pal_sand_wet", "#ddb47c", "#cfa46c", rough=0.9, scale=1.2, bump=0.4),
        "paint": [hq.pbr("pal_paint_red", "#ff6b6b", rough=0.45, coat=0.3),
                  hq.pbr("pal_paint_yellow", "#ffd34d", rough=0.45, coat=0.3),
                  hq.pbr("pal_paint_blue", "#5fb2ff", rough=0.45, coat=0.3),
                  hq.pbr("pal_paint_green", "#6fd39a", rough=0.45, coat=0.3)],
        "red_plastic": hq.pbr("pal_red_plastic", "#ff4f5a", rough=0.3, coat=0.5),
        "yellow_plastic": hq.pbr("pal_yellow_plastic", "#ffc93c", rough=0.3, coat=0.5),
        "blue_plastic": hq.pbr("pal_blue_plastic", "#3fa7f5", rough=0.3, coat=0.5),
        "stick": hq.pbr("pal_stick", "#e8d2a8", rough=0.6),
        "ball": ball_mat(),
        "lawn": sc.stone_mat("pal_lawn", "#5ea84a", "#4b9440", rough=0.9, scale=0.08, bump=0.2),
        "blade": sc.grass_mat("pal_giant_blade", "#3f8a3a", "#a7d77a", "#cbe68a"),
        "stem": hq.pbr("pal_stem", "#7fbf5a", rough=0.6),
        "seed": hq.pbr("pal_seed", "#d9c9a8", rough=0.8),
        "pappus": hq.pbr("pal_pappus", "#ffffff", rough=0.7, sheen=0.8, emit="#ffffff", emit_strength=0.15),
        "dandelion": hq.pbr("pal_dandelion", "#ffd23a", rough=0.6, sheen=0.4),
        "steel": hq.pbr("pal_steel_blue", "#7fa9e8", rough=0.3, metal=0.4, coat=0.4),
        "chain": hq.pbr("pal_chain", "#c9ccd6", rough=0.25, metal=1.0),
    }
    M["pappus_card"] = sc.blade_card(M["pappus"], name="pappus")
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    (bcx, bcz), sand = sandbox(M, pts, head)

    def in_box(gx, gz, m=0.0):
        return abs(gx - bcx) < BOX_HALF + m and abs(gz - bcz) < BOX_HALF + m

    # Lawn of giant grass outside the frame.
    lawn = sc.ground("lawn", M["lawn"], (hx, hz), 520, LAWN_Y, amp=0.6, freq=0.04, res=220, seed=9)
    vg = lawn.vertex_groups.new(name="grass")
    for v in lawn.data.vertices:
        gx, gz = v.co.x, -v.co.y
        if in_box(gx, gz, WALL_W + 1.0) or math.hypot(gx - hx, gz - hz) > 200:
            continue
        w = 1.0 if not in_box(gx, gz, WALL_W + 5.0) else 0.5
        vg.add([v.index], w, "REPLACE")
    sc.scatter(lawn, sc.blade_card(M["blade"]), GRASS // 5, 5.5, size_random=0.6, tilt=0.35, group="grass", seed=3,
               children=5, child_radius=2.2)

    # Toys in the sand.
    for da, dl, s in ((9.0, 16.0, 1.1), (48.0, -26.0, 1.9), (-22.0, -20.0, 0.9), (75.0, 12.0, 1.5),
                      (-40.0, 30.0, 1.6), (30.0, 52.0, 2.2), (95.0, -40.0, 2.0), (-10.0, -48.0, 1.7)):
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < 12 * s or not in_box(gx, gz, -11 * s):
            continue
        if sc.hides_road(samples, gx, gz, 14 * s, 9 * s):
            continue
        sandcastle(M, g2b(gx, -0.3, gz), s, rng)
    bx, bz = rel(head, 26.0, 24.0)
    bucket(M, g2b(bx, -0.4, bz), 1.0, 0.4)
    sx, sz = rel(head, -6.0, -13.0)
    spade(M, g2b(sx, 0.2, sz), 0.9, math.radians(-20))
    ballx, ballz = rel(head, 58.0, 28.0)
    beach_ball(M, g2b(ballx, 6.5, ballz), 7.0)

    # Dandelions on the lawn, clocks and flowers.
    made = 0
    for _ in range(600):
        if made >= 22:
            break
        da, dl = rng.uniform(-60, 120), rng.uniform(-110, 110)
        gx, gz = rel(head, da, dl)
        if in_box(gx, gz, WALL_W + 4):
            continue
        h = rng.uniform(14, 24)
        if sc.hides_road(samples, gx, gz, h + 3, 4):
            continue
        dandelion(M, g2b(gx, LAWN_Y, gz), h, rng, puff=rng.random() < 0.65)
        made += 1
    print("DANDELIONS", made)

    # Star moulds pressed out of the bucket.
    for _ in range(40):
        da, dl = rng.uniform(-30, 70), rng.choice((-1, 1)) * rng.uniform(6, 30)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < 6 or not in_box(gx, gz, -6):
            continue
        plastic = rng.random() < 0.3
        star_mould(M, g2b(gx, -0.2, gz), rng.uniform(2.2, 3.4), rng.uniform(0, 6.28),
                   rng.choice(M["paint"]) if plastic else None)
    # Glass marbles and pebbles near the road: detail for the close game camera.
    marble_cols = ("#ff6b8a", "#4fb6ff", "#ffd24a", "#6fdc9a", "#b48cff")
    marbles = [hq.pbr(f"pal_marble_{i}", c, rough=0.02, transmission=1.0, ior=1.5) for i, c in enumerate(marble_cols)]
    pebble = sc.stone_mat("pal_pebble", "#bfb3a6", "#9e9387", rough=0.7, scale=2.0, bump=0.2)
    mk = 0
    for _ in range(3000):
        if mk >= 140:
            break
        da, dl = rng.uniform(-35, 75), rng.uniform(-24, 24)
        gx, gz = rel(head, da, dl)
        d = sc.dist_to_path(pts, gx, gz)
        if d < 2.2 or not in_box(gx, gz, -4):
            continue
        if rng.random() < 0.22:
            r = rng.uniform(0.7, 1.3)
            if sc.hides_road(samples, gx, gz, r * 2, r):
                continue
            bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=g2b(gx, r - 0.15, gz), segments=48, ring_count=24)
            o = bpy.context.active_object
            o.data.materials.append(rng.choice(marbles))
            hq.smooth_shade(o)
        else:
            r = rng.uniform(0.25, 0.8)
            sc.rock("pebble", g2b(gx, r * 0.25 - 0.1, gz), r, pebble, rng, squash=(1.2, 1.0, 0.55), detail=2,
                    strength=0.15)
        mk += 1
    swing_set(M, pts, head)

    sc.motes(rng, 40, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 9),
             color="#fffbe8", strength=5.0)
    sc.sky_and_sun(sky="#bfe3ff", sky_strength=1.1, sun="#fff0d8", sun_energy=4.8, toward=(0.3, 1.0), elevation=27)
    sc.save_and_render("park", target, LOOK, wide_scale=110.0)


main()
