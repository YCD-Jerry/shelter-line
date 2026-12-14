"""Final drop "memory", bars 81-84, high quality, "grand": a Christmas table at a child's scale.

The line is a small bug crossing a huge wooden table on a red velvet runner. A strawberry shortcake
the size of a house with glowing candles, a teddy bear as tall as a tower, gift boxes and a teacup
stand around it. Past the table edge the room's floor lies 60 m below, and a giant decorated tree
rises from it past the table top. Warm candle light, fairy lights.

blender -b -P hq_memory.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
TABLE_Y = -0.4
FLOOR_Y = -62.0
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.85, "bloom_threshold": 0.75, "bloom_tint": (1.0, 0.9, 0.8),
    "haze": "#ffe6d0", "haze_from": 0.4, "haze_max": 0.22,
    "shadow_tint": (0.9, 0.86, 0.95), "vignette": 0.12, "saturation": 1.3, "shafts": (),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def fur_mat(name, color, color2):
    m = hq.pbr(name, color, rough=0.9, sheen=1.0)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    if "Sheen Roughness" in bsdf.inputs:
        bsdf.inputs["Sheen Roughness"].default_value = 0.6
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 18.0
    nz.inputs["Detail"].default_value = 10.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = lp.hex_rgba(color)
    mix.inputs["B"].default_value = lp.hex_rgba(color2)
    nt.links.new(nz.outputs["Fac"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.45
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def mats():
    cream = hq.pbr("pal_cream", "#fff6ea", rough=0.45, sheen=0.3)
    b = next(n for n in cream.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    if "Subsurface Weight" in b.inputs:
        b.inputs["Subsurface Weight"].default_value = 0.4
    return {
        "wood": hq.varied("pal_table_wood", "#b27a52", "#9a6644", rough=0.35),
        "velvet": hq.pbr("pal_runner", "#b8323a", rough=0.7, sheen=1.0),
        "gold": hq.pbr("pal_gold", "#f6c453", rough=0.25, metal=1.0),
        "cream": cream,
        "sponge": hq.pbr("pal_sponge", "#f3cf8e", rough=0.8),
        "berry": hq.pbr("pal_strawberry", "#e0443a", rough=0.25, coat=0.8),
        "leafy": hq.pbr("pal_calyx", "#4f9a48", rough=0.6),
        "candle": hq.pbr("pal_candle", "#fdf3e6", rough=0.4),
        "stripe": hq.pbr("pal_candle_stripe", "#e85a6a", rough=0.4),
        "flame": hq.pbr("pal_flame", "#ffd27a", emit="#ffb347", emit_strength=25.0),
        "bear": fur_mat("pal_bear", "#c08a5a", "#a87448"),
        "bear_light": fur_mat("pal_bear_light", "#ecd0a8", "#dcbc90"),
        "eye": hq.pbr("pal_eye", "#1a1210", rough=0.1, coat=1.0),
        "gift_a": hq.pbr("pal_gift_teal", "#5ec2c4", rough=0.4),
        "gift_b": hq.pbr("pal_gift_pink", "#f6a2c0", rough=0.4),
        "gift_c": hq.pbr("pal_gift_white", "#f4f1ec", rough=0.4),
        "ribbon": hq.pbr("pal_ribbon", "#d8393a", rough=0.3, sheen=0.5),
        "porcelain": hq.pbr("pal_porcelain", "#fbfaf7", rough=0.12, coat=1.0),
        "tea": hq.pbr("pal_tea", "#8a4a26", rough=0.05),
        "floor": hq.varied("pal_floor_wood", "#8a5a3c", "#76492f", rough=0.4),
        "rug": hq.pbr("pal_rug", "#3f6a5a", rough=0.95, sheen=0.6),
        "needles": hq.pbr("pal_xmas_tree", "#2f6b4f", rough=0.8, sheen=0.3),
        "bauble_r": hq.pbr("pal_bauble_red", "#d8393a", rough=0.1, metal=0.6, coat=1.0),
        "bauble_g": hq.pbr("pal_bauble_gold", "#f6c453", rough=0.1, metal=0.9),
        "bulb": hq.pbr("pal_fairy", "#fff3c4", emit="#ffd98a", emit_strength=18.0),
    }


def ellipsoid(name, center, r, mat, rot=(0, 0, 0), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1.0, location=center)
    o = bpy.context.active_object
    o.name = name
    o.scale = r
    o.rotation_euler = rot
    o.data.materials.append(mat)
    hq.smooth_shade(o)
    return o


def cylinder(name, center, radius, depth, mat, bevel=0.2, seg=96):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=radius, depth=depth, location=center)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    if bevel:
        hq.bevel(o, bevel, 4)
    hq.smooth_shade(o)
    return o


def cake(M, c, rng):
    """Two-tier strawberry shortcake with cream piping, berries and candles. c = Blender base centre."""
    R1, H1, R2, H2 = 16.0, 10.0, 10.5, 7.5
    cylinder("cake_low", c + Vector((0, 0, H1 / 2)), R1, H1, M["cream"], 0.8)
    cylinder("cake_high", c + Vector((0, 0, H1 + H2 / 2)), R2, H2, M["cream"], 0.7)
    # Sponge and berry layer showing as a band.
    cylinder("cake_band", c + Vector((0, 0, H1 * 0.45)), R1 + 0.05, 0.7, M["sponge"], 0.1)
    for ring_r, z, n in ((R1 - 1.0, H1, 30), (R2 - 0.9, H1 + H2, 20)):
        for k in range(n):
            a = k / n * math.tau
            p = c + Vector((math.cos(a) * ring_r, math.sin(a) * ring_r, z + 0.4))
            sc.rock("rosette", p, 1.3, M["cream"], rng, squash=(1, 1, 0.9), detail=3, strength=0.35, noise=0.6)
    for ring_r, z, n in ((R1 - 3.8, H1, 12), (R2 - 3.4, H1 + H2, 8)):
        for k in range(n):
            a = (k + 0.5) / n * math.tau
            p = c + Vector((math.cos(a) * ring_r, math.sin(a) * ring_r, z + 0.9))
            b = ellipsoid("berry", p, (1.6, 1.6, 2.1), M["berry"], rot=(rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), 0))
            ellipsoid("calyx", p + Vector((0, 0, 1.9)), (1.0, 1.0, 0.3), M["leafy"])
    for k in range(5):
        a = k / 5 * math.tau + 0.3
        p = c + Vector((math.cos(a) * 5.0, math.sin(a) * 5.0, H1 + H2))
        cylinder("candle", p + Vector((0, 0, 4.0)), 0.6, 8.0, M["candle"], 0.08, seg=24)
        for j in range(5):
            cylinder("stripe", p + Vector((0, 0, 1.0 + j * 1.5)), 0.62, 0.45, M["stripe"], 0.0, seg=24)
        fl = ellipsoid("flame", p + Vector((0, 0, 8.0 + 1.0)), (0.5, 0.5, 1.1), M["flame"], seg=16)
        fl.visible_shadow = False
        ld = bpy.data.lights.new("candle", "POINT")
        ld.energy = 2500
        ld.color = lp.hex_rgba("#ffb347")[:3]
        ld.shadow_soft_size = 0.4
        lo = hq.link(bpy.data.objects.new("candle_light", ld))
        lo.location = p + Vector((0, 0, 9.4))


def teddy(M, c, s, turn):
    """Sitting teddy bear built from soft ellipsoids; c = Blender base centre, s = scale (1 = 12 m)."""
    parts = []
    def P(x, y, z):
        v = Vector((x, y, z)) * s
        v.rotate(__import__("mathutils").Euler((0, 0, turn)))
        return c + v
    parts.append(ellipsoid("bear_body", P(0, 0, 4.5), Vector((4.2, 3.6, 4.8)) * s, M["bear"], rot=(0, 0, turn)))
    parts.append(ellipsoid("bear_belly", P(-2.2, 0, 4.2), Vector((2.2, 2.6, 3.2)) * s, M["bear_light"], rot=(0, 0, turn)))
    parts.append(ellipsoid("bear_head", P(-0.4, 0, 10.2), Vector((3.4, 3.6, 3.1)) * s, M["bear"], rot=(0, 0, turn)))
    parts.append(ellipsoid("bear_muzzle", P(-3.1, 0, 9.5), Vector((1.4, 1.6, 1.1)) * s, M["bear_light"], rot=(0, 0, turn)))
    parts.append(ellipsoid("bear_nose", P(-4.3, 0, 9.9), Vector((0.45, 0.6, 0.4)) * s, M["eye"], rot=(0, 0, turn)))
    for sy in (-1, 1):
        parts.append(ellipsoid("bear_eye", P(-3.0, sy * 1.3, 11.0), Vector((0.38, 0.38, 0.42)) * s, M["eye"]))
        parts.append(ellipsoid("bear_ear", P(-0.2, sy * 2.7, 12.8), Vector((1.3, 0.7, 1.3)) * s, M["bear"], rot=(0, 0, turn)))
        parts.append(ellipsoid("bear_ear_in", P(-0.6, sy * 2.7, 12.7), Vector((0.8, 0.4, 0.8)) * s, M["bear_light"], rot=(0, 0, turn)))
        parts.append(ellipsoid("bear_arm", P(-1.4, sy * 3.9, 5.6), Vector((1.4, 1.4, 3.2)) * s, M["bear"],
                               rot=(sy * 0.5, -0.5, turn)))
        parts.append(ellipsoid("bear_leg", P(-3.2, sy * 2.2, 1.4), Vector((3.2, 1.6, 1.5)) * s, M["bear"], rot=(0, 0, turn)))
        parts.append(ellipsoid("bear_pad", P(-6.1, sy * 2.2, 1.6), Vector((0.3, 1.2, 1.2)) * s, M["bear_light"], rot=(0, 0, turn)))
    # A ribbon bow at the neck.
    parts.append(ellipsoid("bear_bow", P(-1.6, 0, 7.8), Vector((0.8, 3.4, 0.6)) * s, M["ribbon"], rot=(0, 0, turn)))
    return parts


def gift(M, base_g, size, mat, rng, rot, y0=TABLE_Y):
    gx, gz = base_g
    w, d, h = size * rng.uniform(0.8, 1.2), size * rng.uniform(0.8, 1.2), size * rng.uniform(0.7, 1.1)
    c = g2b(gx, y0 + h / 2, gz)
    box = hq.rounded_box("gift", (w, d, h), c, size * 0.04, mat)
    box.rotation_euler = (0, 0, rot)
    r1 = hq.rounded_box("ribbon", (w * 1.01, size * 0.14, h * 1.01), c, 0.02, M["ribbon"])
    r2 = hq.rounded_box("ribbon", (size * 0.14, d * 1.01, h * 1.01), c, 0.02, M["ribbon"])
    for r in (r1, r2):
        r.rotation_euler = (0, 0, rot)
    top = c + Vector((0, 0, h / 2))
    for sgn in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=size * 0.18, minor_radius=size * 0.05,
                                         location=top + Vector((0, 0, size * 0.12)))
        t = bpy.context.active_object
        t.scale = (1.0, 0.5, 1.0)
        t.rotation_euler = (math.pi / 2, 0, rot + sgn * 0.7)
        t.data.materials.append(M["ribbon"])
        hq.smooth_shade(t)


def xmas_tree(M, base, height, rng):
    gx, gz = base
    tiers = 9
    for i in range(tiers):
        t = i / tiers
        y = FLOOR_Y + height * (0.08 + 0.86 * t)
        r = height * 0.3 * (1 - t) ** 0.9 + 1.0
        th = height * 0.16
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=r, radius2=0.2, depth=th)
        for v in bm.verts:
            if v.co.z < 0:
                v.co.z += rng.uniform(-0.15, 0.15) * r
        o = hq.mesh_obj("xmas_tier", bm, [M["needles"]])
        o.location = g2b(gx, y, gz)
        hq.subsurf(o, 1)
        hq.smooth_shade(o)
        for k in range(int(8 + 14 * (1 - t))):
            a = rng.uniform(0, math.tau)
            rr = r * rng.uniform(0.75, 0.98)
            p = g2b(gx + math.cos(a) * rr, y - th * 0.42 + rng.uniform(0, th * 0.2), gz + math.sin(a) * rr)
            if rng.random() < 0.45:
                b = ellipsoid("bauble", p, (0.9, 0.9, 0.9), rng.choice((M["bauble_r"], M["bauble_g"])), seg=24)
            else:
                b = ellipsoid("tree_light", p, (0.35, 0.35, 0.35), M["bulb"], seg=12)
                b.visible_shadow = False
    st = sc.rock("star", g2b(gx, FLOOR_Y + height + 1.5, gz), 2.0, M["bulb"], rng, detail=1, strength=0.0)
    st.visible_shadow = False


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(81)
    M = mats()
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # Table top (planks), its edge on the right; the runner under the road.
    tx, tz = rel(head, 10, 0)
    bm = bmesh.new()
    lay = bm.faces.layers.float.new("plank")
    W, D, T = 200.0, 84.0, 4.0
    n = 20
    for i in range(n):
        x0 = -W / 2 + i * W / n
        res = bmesh.ops.create_cube(bm, size=1.0)
        val = rng.random()
        for v in res["verts"]:
            v.co = Vector(((x0 + (v.co.x + 0.5) * W / n * 0.995), v.co.y * D, (v.co.z - 0.5) * T))
        for f in {f for v in res["verts"] for f in v.link_faces}:
            f[lay] = val
    top = hq.mesh_obj("table", bm, [M["wood"]])
    top.location = g2b(tx, TABLE_Y, tz)
    top.rotation_euler = (0, 0, math.radians(-45))
    hq.bevel(top, 0.08, 2)

    rects, walked = [], 0.0
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        rects.append((x0 - 3.2, x1 + 3.2, z0 - 3.2, z1 + 3.2))
    sc.union_slab("runner", rects, TABLE_Y - 0.02, TABLE_Y + 0.05, M["velvet"], 0.03)

    # Room floor far below, with a rug; the giant decorated tree rising from it.
    sc.ground("floor", M["floor"], (hx, hz), 500, FLOOR_Y, amp=0.0, res=20)
    fx, fz = rel(head, 40, 50)
    ellipsoid("rug", g2b(fx, FLOOR_Y + 0.05, fz), (55, 40, 0.15), M["rug"], seg=64)
    xmas_tree(M, rel(head, 34, 70), 110.0, rng)

    # Down on the floor: the table's legs, a toy train circling, presents and toy blocks.
    for lx in (-93.0, 93.0):
        for ly in (-36.0, 36.0):
            c = g2b(tx, 0, tz) + Matrix.Rotation(math.radians(-45), 3, "Z") @ Vector((lx, ly, 0))
            cylinder("table_leg", Vector((c.x, c.y, (FLOOR_Y + TABLE_Y - 4) / 2)), 3.2, TABLE_Y - 4 - FLOOR_Y,
                     M["wood"], 0.3, seg=48)
    trx, trz = rel(head, 72, 50)
    track_m = hq.pbr("pal_track", "#b8bcc8", rough=0.3, metal=0.8)
    sleeper_m = hq.pbr("pal_sleeper", "#7a5236", rough=0.7)
    def oval(t, off):
        a = t * math.tau
        al, la = 36 * math.cos(a), (8 + off) * math.sin(a)
        x, z = at(head[0] + 72 + al, head[1] + 50 + la)
        return g2b(x, FLOOR_Y + 0.6, z)
    for off in (-1.0, 1.0):
        hq.tube_curve("rail", [tuple(oval(k / 64, off)) for k in range(64)], 0.22, track_m, closed=True)
    for k in range(48):
        p0, p1 = oval(k / 48, -1.6), oval(k / 48, 1.6)
        mid = (p0 + p1) / 2
        sl = hq.rounded_box("sleeper", ((p1 - p0).length, 0.9, 0.35), mid - Vector((0, 0, 0.3)), 0.05, sleeper_m)
        d = p1 - p0
        sl.rotation_euler = (0, 0, math.atan2(d.y, d.x))
    car_cols = ["#e8473f", "#3f8fe8", "#f2c23a", "#4fbf86"]
    for k in range(4):
        t = 0.62 + k * 0.045
        p, q = oval(t, 0), oval(t + 0.01, 0)
        d = q - p
        ang = math.atan2(d.y, d.x)
        cm = hq.pbr(f"pal_train_{k}", car_cols[k], rough=0.35, coat=0.6)
        body = hq.rounded_box("train_car", (6.5, 3.2, 3.4 if k else 4.2), p + Vector((0, 0, 2.6)), 0.4, cm)
        body.rotation_euler = (0, 0, ang)
        if k == 0:
            ch = cylinder("chimney", p + Vector((0, 0, 5.8)), 0.7, 2.0, M["ribbon"], 0.1, seg=24)
        for sx in (-2.0, 2.0):
            for sy in (-1.7, 1.7):
                w = p + Matrix.Rotation(ang, 3, "Z") @ Vector((sx, sy, 1.0))
                bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=1.0, depth=0.5, location=w,
                                                    rotation=(math.pi / 2, 0, ang))
                bpy.context.active_object.data.materials.append(track_m)
    for k in range(9):
        gx, gz = rel(head, 35 + k * 9 + rng.uniform(-3, 3), -52 + rng.uniform(-6, 6))
        gift(M, (gx, gz), rng.uniform(6, 11), M[rng.choice(("gift_a", "gift_b", "gift_c"))], rng,
             rng.uniform(0, 1.5), y0=FLOOR_Y)
    block_cols = ["#ff7b6b", "#6bb7ff", "#ffd45c", "#7ad99b", "#c79bff"]
    for k in range(10):
        gx, gz = rel(head, rng.uniform(40, 115), rng.uniform(-62, -44))
        b = hq.rounded_box("toy_block", (4.5, 4.5, 4.5), g2b(gx, FLOOR_Y + 2.25, gz), 0.4,
                           hq.pbr(f"pal_block_{k}", rng.choice(block_cols), rough=0.5))
        b.rotation_euler = (0, 0, rng.uniform(0, 1.5))
    for gx_, gz_ in (rel(head, 70, 52), rel(head, 70, -52)):
        ld0 = bpy.data.lights.new("floor_glow", "POINT")
        ld0.energy = 60000
        ld0.color = lp.hex_rgba("#ffc98a")[:3]
        ld0.shadow_soft_size = 10
        hq.link(bpy.data.objects.new("floor_glow", ld0)).location = g2b(gx_, FLOOR_Y + 25, gz_)

    # The cake, up-screen left; the bear on the right; gifts and the teacup around.
    cx, cz = rel(head, 26, -30)
    cake(M, g2b(cx, TABLE_Y, cz), rng)
    bx, bz = rel(head, 20, 24)
    teddy(M, g2b(bx, TABLE_Y, bz), 2.0, math.radians(-45))
    for da, dl, sz, key, rot in ((-10, 16, 9.0, "gift_a", 0.4), (-20, -17, 11.0, "gift_b", 1.1), (4, -16, 6.0, "gift_c", 0.2),
                                 (-30, 20, 7.0, "gift_c", 0.9), (-2, 30, 7.5, "gift_b", 0.6), (-34, -26, 8.0, "gift_a", 1.3)):
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < sz + 2.5 or sc.hides_road(samples, gx, gz, TABLE_Y + sz * 1.2, sz * 0.8):
            continue
        gift(M, (gx, gz), sz, M[key], rng, rot)
    ux, uz = rel(head, -18, -12)
    if not sc.hides_road(samples, ux, uz, 7.5, 7.5):
        cylinder("cup", g2b(ux, TABLE_Y + 3.6, uz), 5.0, 7.2, M["porcelain"], 0.4)
        cylinder("tea", g2b(ux, TABLE_Y + 6.6, uz), 4.6, 0.3, M["tea"], 0.0)
        ellipsoid("saucer", g2b(ux, TABLE_Y + 0.25, uz), (8.5, 8.5, 0.5), M["porcelain"], seg=64)

    # Close to the road: giant sugar sprinkles, cookie crumbs, a silver spoon lying flat.
    spr = [hq.pbr(f"pal_sprinkle_{i}", c, rough=0.3, coat=0.6) for i, c in
           enumerate(("#ff9ec4", "#8fd6ff", "#ffe07a", "#a8e6a0", "#ffffff", "#c9a8f0"))]
    for _ in range(320):
        da, dl = rng.uniform(-26, 30), rng.uniform(-16, 16)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < 4.0:
            continue
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.22, depth=1.1, location=g2b(gx, TABLE_Y + 0.22, gz))
        o = bpy.context.active_object
        o.rotation_euler = (math.pi / 2, 0, rng.uniform(0, math.tau))
        o.data.materials.append(rng.choice(spr))
        hq.bevel(o, 0.2, 3, angle=False)
        hq.smooth_shade(o)
    M["cookie"] = sc.stone_mat("pal_cookie", "#e0a868", "#c98a4e", rough=0.85, scale=1.2, bump=0.6)
    for _ in range(22):
        da, dl = rng.uniform(-26, 30), rng.uniform(-16, 16)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < 4.5:
            continue
        sz = rng.uniform(0.4, 1.4)
        sc.rock("crumb", g2b(gx, TABLE_Y + sz * 0.2, gz), sz, M["cookie"], rng, squash=(1, 0.8, 0.5), detail=2,
                strength=0.4)
    M["silver"] = hq.pbr("pal_silver", "#e8eaf0", rough=0.12, metal=1.0)
    sx, sz_ = rel(head, -6, -9)
    bowl = ellipsoid("spoon_bowl", g2b(sx, TABLE_Y + 0.5, sz_), (4.0, 2.8, 0.6), M["silver"], rot=(0, 0, math.radians(-45)))
    hx2, hz2 = rel(head, -22, -9)
    handle = hq.tube_curve("spoon_handle", [tuple(g2b(sx, TABLE_Y + 0.7, sz_) + Vector((0, 0, 0))),
                                            tuple(g2b((sx + hx2) / 2, TABLE_Y + 1.2, (sz_ + hz2) / 2)),
                                            tuple(g2b(hx2, TABLE_Y + 0.6, hz2))], 0.6, M["silver"])
    handle.data.bevel_resolution = 4

    sc.motes(rng, 70, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 14),
             color="#ffe6c0", strength=5.0)
    sc.sky_and_sun(sky="#3a2a3a", sky_strength=0.6, sun="#ffd9b0", sun_energy=2.6, sun_angle=6.0,
                   toward=(0.5, 0.85), elevation=40)
    ld = bpy.data.lights.new("window", "AREA")
    ld.size = 80
    ld.energy = 15000
    ld.color = lp.hex_rgba("#ffe2c4")[:3]
    lo = hq.link(bpy.data.objects.new("window", ld))
    wx, wz = rel(head, -30, -40)
    lo.location = g2b(wx, 60, wz)
    lo.rotation_euler = (g2b(hx, 0, hz) - lo.location).to_track_quat("-Z", "Y").to_euler()
    sc.height_fog("#4a3448", -10.0, FLOOR_Y, max_f=0.44, skip=("pal_road", "pal_line", "pal_mote", "pal_fairy", "pal_flame"))
    sc.save_and_render("memory", target, LOOK, wide_scale=110.0)


main()
