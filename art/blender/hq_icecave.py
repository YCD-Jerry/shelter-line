"""Chorus 1, part 2 (before the aurora), high quality: the ice-pillar cave.

The road crosses a snow bridge over an abyss filled with giant ice crystals: clusters of
hexagonal prisms with pointed tips, hundreds of them, rising from blue mist. Some glow from inside
(in the game they light up one by one on the snare roll). Icicles hang under the bridge.

blender -b -P hq_icecave.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Euler, Vector  # noqa: E402

import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
H = math.sqrt(0.5)
FLOOR_Y = -80.0

LOOK = {
    "bloom": 0.9, "bloom_threshold": 0.7, "bloom_tint": (0.85, 0.95, 1.0),
    "haze": "#bfe6ff", "haze_from": 0.45, "haze_max": 0.15,
    "shadow_tint": (0.85, 0.92, 1.0), "vignette": 0.14, "saturation": 1.25,
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def ice_mat(name, tint, glow, glow_strength):
    """Faceted ice: cool body colour deepening toward the base, bright rims where the facets turn
    away (Fresnel), and an inner glow that rises toward the tip."""
    m = hq.pbr(name, tint, rough=0.06, coat=0.8, transmission=0.35, ior=1.31)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    up = nt.nodes.new("ShaderNodeMapRange")
    up.inputs["From Min"].default_value = 0.0
    up.inputs["From Max"].default_value = 1.0
    nt.links.new(sep.outputs["Z"], up.inputs["Value"])
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.4
    rim = nt.nodes.new("ShaderNodeMath")
    rim.operation = "ADD"
    nt.links.new(lw.outputs["Fresnel"], rim.inputs[0])
    nt.links.new(up.outputs[0], rim.inputs[1])
    sq = nt.nodes.new("ShaderNodeMath")
    sq.operation = "MULTIPLY"
    sq.inputs[1].default_value = glow_strength
    nt.links.new(rim.outputs[0], sq.inputs[0])
    bsdf.inputs["Emission Color"].default_value = lp.hex_rgba(glow)
    nt.links.new(sq.outputs[0], bsdf.inputs["Emission Strength"])
    col = nt.nodes.new("ShaderNodeMix")
    col.data_type = "RGBA"
    col.inputs["A"].default_value = lp.hex_rgba("#1f4f8a")
    col.inputs["B"].default_value = lp.hex_rgba(tint)
    nt.links.new(up.outputs[0], col.inputs["Factor"])
    nt.links.new(col.outputs["Result"], bsdf.inputs["Base Color"])
    return m


def crystal_proto(mat):
    """A hexagonal prism, 1 m across and 1 m long along +Z, with a pyramidal tip (object Z 0..1)."""
    def build():
        bm = bmesh.new()
        ring0, ring1 = [], []
        for k in range(6):
            a = k / 6 * math.tau
            ring0.append(bm.verts.new((math.cos(a) * 0.5, math.sin(a) * 0.5, 0.0)))
            ring1.append(bm.verts.new((math.cos(a) * 0.46, math.sin(a) * 0.46, 0.8)))
        tip = bm.verts.new((0, 0, 1.0))
        for k in range(6):
            j = (k + 1) % 6
            bm.faces.new((ring0[k], ring0[j], ring1[j], ring1[k]))
            bm.faces.new((ring1[k], ring1[j], tip))
        bm.faces.new(list(reversed(ring0)))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = hq.mesh_obj("crystal", bm, [mat])
        hq.bevel(o, 0.015, 2)
    return sc.proto(build)


def place(coll, loc, rot, scale):
    e = bpy.data.objects.new("crystal_inst", None)
    e.instance_type = "COLLECTION"
    e.instance_collection = coll
    e.location = loc
    e.rotation_euler = rot
    e.scale = scale
    bpy.context.scene.collection.objects.link(e)
    return e


def tip_height(base, rot, length):
    d = Euler(rot).to_matrix() @ Vector((0, 0, 1))
    return base.z + d.z * length


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(29)
    M = {
        "snow": sc.stone_mat("pal_snow_bridge", "#f7fbff", "#e3eef8", rough=0.7, scale=0.8, bump=0.3),
        "icicle": hq.pbr("pal_icicle", "#d8f2ff", rough=0.05, transmission=0.6, emit="#9fe3ff", emit_strength=0.4),
        "rock": sc.strata_mat("pal_ice_rock", ["#2a3a5c", "#34507a", "#22304e", "#3e5f8a"], scale=0.1, distortion=1.5),
    }
    ices = [ice_mat("pal_ice_cyan", "#bfefff", "#7fe6ff", 0.42),
            ice_mat("pal_ice_blue", "#a9c9ff", "#6fa8ff", 0.32),
            ice_mat("pal_ice_glow", "#e8fbff", "#9ff6ff", 2.0),
            ice_mat("pal_ice_violet", "#d2c4ff", "#b49cff", 0.5)]
    protos = [crystal_proto(m) for m in ices]
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # Snow bridge under the road, with icicles hanging from it.
    rects = []
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        rects.append((x0 - 1.7, x1 + 1.7, z0 - 1.7, z1 + 1.7))
    sc.union_slab("bridge", rects, -2.0, -0.36, M["snow"], 0.35)
    ic = 0
    for _ in range(3000):
        if ic >= 380:
            break
        s = rng.uniform(0, 110)
        x, z = sc.point_at(pts, s)
        gx, gz = x + rng.uniform(-2.6, 2.6), z + rng.uniform(-2.6, 2.6)
        d = sc.dist_to_path(pts, gx, gz)
        if not (1.9 < d < 2.6):
            continue
        L = rng.uniform(0.8, 4.5)
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=rng.uniform(0.12, 0.3), radius2=0.0, depth=L,
                                        location=g2b(gx, -2.0 - L / 2, gz), rotation=(math.pi, 0, 0))
        bpy.context.active_object.data.materials.append(M["icicle"])
        ic += 1

    # The crystal abyss: clusters of prisms fanning out from points deep below.
    n_cl, made = 0, 0
    for _ in range(4000):
        if n_cl >= 150:
            break
        da, dl = rng.uniform(-70, 120), rng.uniform(-90, 90)
        gx, gz = rel(head, da, dl)
        d = sc.dist_to_path(pts, gx, gz)
        if d < 4:
            continue
        base_y = rng.uniform(FLOOR_Y, -22)
        big = rng.random() < 0.25
        k_n = rng.randint(5, 11)
        for _k in range(k_n):
            r = rng.uniform(1.5, 4.5) * (1.8 if big else 1.0)
            length = r * rng.uniform(5, 11)
            tilt = rng.uniform(0, 0.55)
            yaw = rng.uniform(0, math.tau)
            rot = (tilt * math.cos(yaw), tilt * math.sin(yaw), rng.uniform(0, 1))
            base = g2b(gx + rng.uniform(-3, 3), base_y, gz + rng.uniform(-3, 3))
            top = tip_height(base, rot, length)
            # Keep tips below the road wherever they could cover it.
            if top > -1.0:
                tx = base.x + (Euler(rot).to_matrix() @ Vector((0, 0, length))).x
                tz = -(base.y + (Euler(rot).to_matrix() @ Vector((0, 0, length))).y)
                if sc.hides_road(samples, tx, tz, top, r * 1.2) or sc.dist_to_path(pts, tx, tz) < r + 3:
                    length *= max(0.2, (-2.0 - base.z) / max(1.0, top - base.z))
            pi = rng.choices(range(4), weights=(4, 3, 1.3, 1.5))[0]
            place(protos[pi], base, rot, (r, r, length))
            made += 1
        n_cl += 1
    print("CRYSTALS", made, "CLUSTERS", n_cl)

    # Walls of the cave far to the sides: dark blue rock masses with crystals on them.
    for side in (-1, 1):
        for k in range(7):
            da = -60 + k * 30 + rng.uniform(-8, 8)
            dl = side * rng.uniform(85, 105)
            gx, gz = rel(head, da, dl)
            sc.rock("cave_wall", g2b(gx, -30, gz), rng.uniform(20, 32), M["rock"], rng, squash=(1.2, 1.0, 1.6),
                    detail=4, strength=0.3)

    # Light: the cave glows from below; a cold moon through an opening above.
    for _ in range(10):
        da, dl = rng.uniform(-40, 100), rng.uniform(-70, 70)
        gx, gz = rel(head, da, dl)
        ld = bpy.data.lights.new("deep_glow", "POINT")
        ld.energy = rng.uniform(25000, 55000)
        ld.color = lp.hex_rgba(rng.choice(("#7fe6ff", "#9fb8ff", "#b9a0ff")))[:3]
        ld.shadow_soft_size = 8.0
        lo = hq.link(bpy.data.objects.new("deep_glow", ld))
        lo.location = g2b(gx, rng.uniform(-70, -40), gz)
    sc.motes(rng, 80, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(-6, 10),
             color="#dff6ff", strength=6.0)
    sc.sky_and_sun(sky="#132a4f", sky_strength=0.6, sun="#cfe4ff", sun_energy=2.2, toward=(0.6, 0.8), elevation=45)
    sc.height_fog("#1c4f86", -12.0, FLOOR_Y, max_f=0.6, skip=("pal_road", "pal_line", "pal_mote", "pal_ice_glow"))
    sc.save_and_render("icecave", target, LOOK, wide_scale=110.0)


main()
