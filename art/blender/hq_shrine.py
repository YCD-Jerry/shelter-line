"""Final drop "memory", bars 85-88, high quality, "grand": the shrine approach.

The road runs along a vermilion wooden approach-bridge with low railings and stone lanterns, high
over a mossy gorge. Below, on both slopes, tunnels of hundreds of vermilion torii gates wind down
through cedar forest toward a stream in the mist; a shrine hall stands on a terrace up-screen.
Sakura petals drift in the air.

blender -b -P hq_shrine.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
STREAM_Y = -55.0
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.65, "bloom_threshold": 0.82, "bloom_tint": (1.0, 0.92, 0.9),
    "haze": "#dcefe6", "haze_from": 0.4, "haze_max": 0.3,
    "shadow_tint": (0.86, 0.92, 0.95), "vignette": 0.08, "saturation": 1.3,
    "shafts": ((0.28, 0.04, 0.08), (0.46, 0.06, 0.06), (0.66, 0.03, 0.07)),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def box(name, size, center, mat, bev=0.03):
    return hq.rounded_box(name, size, center, bev, mat)


def torii_proto(M):
    """One torii at the origin (z up), opening along local X: pillars at y = +-1.6."""
    def build():
        for sy in (-1, 1):
            bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.24, depth=4.4, location=(0, sy * 1.6, 2.2))
            p = bpy.context.active_object
            p.data.materials.append(M["vermilion"])
            hq.smooth_shade(p)
            bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.3, depth=0.5, location=(0, sy * 1.6, 0.25))
            b = bpy.context.active_object
            b.data.materials.append(M["black"])
        box("nuki", (0.25, 4.2, 0.3), Vector((0, 0, 3.5)), M["vermilion"])
        box("kasagi", (0.4, 4.9, 0.32), Vector((0, 0, 4.4)), M["vermilion"])
        k2 = box("kasagi_top", (0.5, 5.3, 0.22), Vector((0, 0, 4.7)), M["vermilion_dark"])
        sd = k2.modifiers.new("bend", "SIMPLE_DEFORM")
        sd.deform_method = "BEND"
        sd.deform_axis = "X"
        sd.angle = math.radians(-12)
    return sc.proto(build)


def cedar_proto(M, h, rng):
    def build():
        hq.tube_curve("cedar_trunk", [(0, 0, -0.5), (0, 0, h * 0.5)], h * 0.025, M["bark"])
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=16, radius1=h * 0.17, radius2=0.1, depth=h * 0.8)
        o = hq.mesh_obj("cedar", bm, [M["cedar"]])
        o.location = (0, 0, h * 0.58)
        tex = bpy.data.textures.new("cedar_n", "CLOUDS")
        tex.noise_scale = h * 0.06
        hq.subsurf(o, 2)
        d = o.modifiers.new("d", "DISPLACE")
        d.texture = tex
        d.strength = h * 0.05
        hq.smooth_shade(o)
    return sc.proto(build)


def lantern(M, base):
    x, y, z = base
    box("lantern_base", (0.7, 0.7, 0.3), Vector((x, y, z + 0.15)), M["stone"])
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.14, depth=1.0, location=(x, y, z + 0.8))
    bpy.context.active_object.data.materials.append(M["stone"])
    box("lantern_light", (0.55, 0.55, 0.5), Vector((x, y, z + 1.55)), M["glow"])
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.65, radius2=0.08, depth=0.45, location=(x, y, z + 2.0))
    c = bpy.context.active_object
    c.rotation_euler = (0, 0, math.radians(45))
    c.data.materials.append(M["stone"])


def shrine_hall(M, base):
    """A shrine hall: stone plinth and steps, raised veranda, vermilion columns, white walls, and a
    sweeping copper-green hip roof with flared eaves. Built at the origin (front toward local +Y),
    then parented to one empty placed at `base` and turned to face the camera."""
    parts = []

    def add(o):
        parts.append(o)
        return o

    add(box("hall_plinth", (19, 15, 1.0), Vector((0, 0, 0.5)), M["stone"], 0.08))
    add(box("hall_plinth2", (17, 13, 0.8), Vector((0, 0, 1.4)), M["stone"], 0.06))
    for k in range(4):
        add(box("hall_step", (6, 1.2, 0.45 * (k + 1)), Vector((0, 7.5 + 1.2 * (3 - k) - 0.6 + 1.2, 0.225 * (k + 1))),
                M["stone"], 0.04))
    add(box("hall_veranda", (15.5, 11.5, 0.35), Vector((0, 0, 1.98)), M["wood"], 0.04))
    W, D, PH = 13.0, 9.0, 5.2
    for i in range(5):
        for j in range(4):
            if 0 < i < 4 and 0 < j < 3:
                continue
            x, y = -W / 2 + W * i / 4, -D / 2 + D * j / 3
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.36, depth=PH, location=(x, y, 2.15 + PH / 2))
            c = add(bpy.context.active_object)
            c.data.materials.append(M["vermilion"])
            hq.smooth_shade(c)
    add(box("hall_walls", (W - 1.2, D - 1.2, PH - 0.4), Vector((0, 0, 2.15 + PH / 2 - 0.2)), M["plaster"], 0.03))
    for z in (2.15 + 1.0, 2.15 + PH - 0.35):
        add(box("hall_beam", (W + 0.4, D + 0.4, 0.4), Vector((0, 0, z)), M["vermilion"], 0.04))
    # Front doors: dark lattice panels between the middle columns.
    add(box("hall_door", (W / 2, 0.2, PH - 1.8), Vector((0, D / 2 - 0.55, 2.15 + (PH - 1.8) / 2 + 1.2)), M["black"], 0.02))
    # Roof: concave hip surface, eaves flared and corners lifted.
    RW, RD, RH, ridge = 21.0, 16.5, 6.2, 0.38
    bm = bmesh.new()
    n = 48
    grid = []
    for a in range(n + 1):
        row = []
        for b in range(n + 1):
            x = -RW / 2 + RW * a / n
            y = -RD / 2 + RD * b / n
            u, v = abs(x) / (RW / 2), abs(y) / (RD / 2)
            t = max(v, (u - ridge) / (1 - ridge))
            z = RH * (1 - t) ** 1.7 + 0.9 * (u * v) ** 4
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for a in range(n):
        for b in range(n):
            bm.faces.new((grid[a][b], grid[a + 1][b], grid[a + 1][b + 1], grid[a][b + 1]))
    roof = add(hq.mesh_obj("hall_roof", bm, [M["copper"]], smooth=True))
    roof.location = (0, 0, 2.15 + PH + 0.1)
    so = roof.modifiers.new("thick", "SOLIDIFY")
    so.thickness = 0.55
    so.offset = -1
    add(box("hall_ridge", (RW * ridge * 2 + 1.0, 0.7, 0.6), Vector((0, 0, 2.15 + PH + 0.1 + RH + 0.15)), M["black"], 0.1))
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.45, location=(sx * (RW * ridge + 0.5), 0, 2.15 + PH + RH + 0.6))
        g = add(bpy.context.active_object)
        g.data.materials.append(M["gold"])
        hq.smooth_shade(g)
    root = bpy.data.objects.new("shrine_hall", None)
    hq.link(root)
    for o in parts:
        o.parent = root
    root.location = base
    return root


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    bpy.context.scene.cycles.volume_bounces = 1
    bpy.context.scene.cycles.volume_step_rate = 4.0
    rng = random.Random(85)
    M = {
        "vermilion": hq.pbr("pal_shrine_red", "#d8402f", rough=0.45, coat=0.3),
        "black": hq.pbr("pal_shrine_black", "#23201f", rough=0.5),
        "vermilion_dark": hq.pbr("pal_shrine_red_dark", "#c0382a", rough=0.5),
        "plaster": hq.pbr("pal_plaster", "#f6f1e8", rough=0.8),
        "copper": sc.stone_mat("pal_copper_roof", "#5fa594", "#4a8a7c", rough=0.45, scale=0.6, bump=0.1),
        "gold": hq.pbr("pal_gold", "#e9c06a", rough=0.25, metal=1.0),
        "wood": hq.pbr("pal_deck_wood", "#a8684a", rough=0.6),
        "stone": sc.stone_mat("pal_path_stone", "#d9d2c5", "#bdb4a6", rough=0.8, scale=1.5),
        "glow": hq.pbr("pal_lantern", "#fff0d6", emit="#ffd9a0", emit_strength=2.5),
        "moss": sc.stone_mat("pal_moss", "#5f8f4a", "#2f4a2a", rough=0.9, scale=0.05, bump=0.3),
        "cliff": sc.strata_mat("pal_mossy_rock", ["#6f7a64", "#8a917c", "#5a6a50"], scale=0.15, distortion=1.0),
        "cedar": sc.leaf_mat("pal_cedar", "#2f5a3a", "#3f6f44"),
        "bark": hq.pbr("pal_bark", "#6a4e44", rough=0.8),
        "sakura": sc.leaf_mat("pal_sakura", "#ffc6d9", "#ffaecb"),
        "water": hq.pbr("pal_stream", "#6fc6c0", rough=0.05, transmission=0.4, ior=1.33),
        "cloud": sc.vol_cloud_mat(emission=0.35, density=1.6),
    }
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # The approach-bridge: a vermilion deck under the road with railings, on tall posts.
    rects = []
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        rects.append((x0 - 2.4, x1 + 2.4, z0 - 2.4, z1 + 2.4))
    sc.union_slab("deck", rects, -1.1, -0.36, M["wood"], 0.04)
    sc.union_slab("deck_beam", [(r[0] + 0.3, r[1] - 0.3, r[2] + 0.3, r[3] - 0.3) for r in rects], -2.2, -1.1,
                  M["vermilion"], 0.04)
    # Railing posts and lanterns along both edges.
    s = 0.0
    total = sum(abs(b[0] - a[0]) + abs(b[1] - a[1]) for a, b in zip(pts, pts[1:]))
    k = 0
    while s < total:
        x, z = sc.point_at(pts, s)
        a, l = to_along_lat(x, z)
        for side in (-1, 1):
            gx, gz = at(a, l + side * 2.6)
            if sc.dist_to_path(pts, gx, gz) < 2.2:
                continue
            box("rail_post", (0.22, 0.22, 1.0), g2b(gx, -0.36 + 0.5, gz), M["vermilion"])
            if k % 6 == 0:
                lantern(M, g2b(at(a, l + side * 3.6)[0], -1.1, at(a, l + side * 3.6)[1]))
        # Tall posts down to the gorge every ~9 m.
        if k % 6 == 3:
            for side in (-1, 1):
                gx, gz = at(a, l + side * 1.8)
                hq.tube_curve("bridge_post", [tuple(g2b(gx, -2.2, gz)), tuple(g2b(gx, STREAM_Y - 2, gz))], 0.4,
                              M["vermilion"])
        s += 1.5
        k += 1

    # Gorge: slopes falling from the bridge to the stream, with rock where steep.
    cx, cz = rel(head, 20, 0)
    g = sc.ground("gorge", M["moss"], (cx, cz), 380, -3.0, amp=0.0, res=280)
    g.data.materials.append(M["cliff"])
    ph = [rng.uniform(0, 6.28) for _ in range(3)]
    for v in g.data.vertices:
        gx, gz = v.co.x, -v.co.y
        d = sc.dist_to_path(pts, gx, gz)
        y = -3.0 - min(-STREAM_Y - 3, 0.9 * max(0.0, 30 - d) ** 1.15) - 0.03 * d
        y += 2.0 * math.sin(gx * 0.08 + ph[0]) * math.cos(gz * 0.07 + ph[1])
        if d < 30:
            y = min(y, STREAM_Y + (30 - d) * 0.0 + 0.0) if d < 6 else y
        v.co.z = y
    g.data.update()
    for p in g.data.polygons:
        p.use_smooth = True
        if p.normal.z < 0.55:
            p.material_index = 1
    bpy.ops.mesh.primitive_plane_add(size=500, location=g2b(hx, STREAM_Y + 0.5, hz))
    bpy.context.active_object.data.materials.append(M["water"])

    def ground_y(gx, gz):
        d = sc.dist_to_path(pts, gx, gz)
        y = -3.0 - min(-STREAM_Y - 3, 0.9 * max(0.0, 30 - d) ** 1.15) - 0.03 * d
        y += 2.0 * math.sin(gx * 0.08 + ph[0]) * math.cos(gz * 0.07 + ph[1])
        return y

    # Torii tunnels winding down the slopes.
    tp = torii_proto(M)
    n_t = 0
    for side, phase in ((1, 0.0), (-1, 2.0)):
        for i in range(400):
            t = i / 400
            da = -40 + t * 120
            dl = side * (14 + 7 * math.sin(t * 9 + phase) + 4 * math.sin(t * 23 + phase))
            gx, gz = rel(head, da, dl)
            y = ground_y(gx, gz)
            if y > -6:
                continue
            nx, nz = rel(head, da + 0.3, side * (14 + 7 * math.sin((t + 0.001) * 9 + phase)
                                                  + 4 * math.sin((t + 0.001) * 23 + phase)))
            ang = math.atan2(-(nz - gz), nx - gx)
            e = sc.instance(tp, g2b(gx, y - 0.2, gz), 1.0, ang)
            n_t += 1
    print("TORII", n_t)

    # Cedar forest on the slopes (not where the torii tunnels run), a few sakura.
    protos = [cedar_proto(M, h, rng) for h in (10, 14, 18)]
    n_c = 0
    for _ in range(20000):
        if n_c >= 340:
            break
        da, dl = rng.uniform(-45, 85), rng.uniform(-60, 60)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < 6:
            continue
        y = ground_y(gx, gz)
        j = rng.randrange(3)
        hh = (10, 14, 18)[j]
        if y + hh > -1 and sc.hides_road(samples, gx, gz, y + hh, hh * 0.2):
            continue
        side = 1 if dl > 0 else -1
        t = (da + 40) / 120
        tl = side * (14 + 7 * math.sin(t * 9 + (0.0 if side > 0 else 2.0)) + 4 * math.sin(t * 23 + (0.0 if side > 0 else 2.0)))
        if abs(dl - tl) < 8.0:
            continue
        sc.instance(protos[j], g2b(gx, y - 0.3, gz), rng.uniform(0.8, 1.2), rng.uniform(0, math.tau))
        n_c += 1
    print("CEDARS", n_c)
    for _ in range(10):
        da, dl = rng.uniform(-30, 60), rng.choice((-1, 1)) * rng.uniform(8, 30)
        gx, gz = rel(head, da, dl)
        y = ground_y(gx, gz)
        if y + 9 > -1 and sc.hides_road(samples, gx, gz, y + 9, 4):
            continue
        sc.big_tree("sakura", (gx, gz), y - 0.2, 9.0, M["bark"], M["sakura"], rng, clumps=45)

    # Shrine hall on a terrace up-screen.
    sx, sz = rel(head, 48, 16)
    sy = ground_y(sx, sz)
    hall = shrine_hall(M, g2b(sx, sy, sz))
    hall.rotation_euler = (0, 0, math.radians(45))
    for k in (-1, 1):
        fx, fz = rel(head, 48 - 11.5, 16 + k * 5.0)
        lantern(M, g2b(fx, ground_y(fx, fz), fz))

    for _ in range(6):
        da, dl = rng.uniform(-10, 80), rng.choice((-1, 1)) * rng.uniform(20, 50)
        gx, gz = rel(head, da, dl)
        sc.vol_cloud(rng, g2b(gx, rng.uniform(-48, -36), gz), rng.uniform(8, 12), M["cloud"], flat=0.4)
    sc.motes(rng, 140, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 16, head[1] + 16), height=(0.5, 12),
             color="#ffc6d9", strength=3.0)
    sc.sky_and_sun(sky="#cfe6e0", sky_strength=1.1, sun="#fff1dc", sun_energy=4.4, toward=(0.3, 1.0), elevation=40)
    sc.height_fog("#cfe6e0", -10.0, STREAM_Y, max_f=0.55)
    sc.save_and_render("shrine", target, LOOK, wide_scale=110.0)


main()
