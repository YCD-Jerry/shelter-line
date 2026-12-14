"""Verse 2 "bamboo" (bars 49-52), high quality, v2 "grand": water terraces and bamboo groves.

The road floats on the highest of a great staircase of flooded terraces that steps down on both
sides into the mist, 50 m and more. Every terrace is a sheet of still water mirroring the sky,
held by mossy stone risers; tall bamboo groves stand on the terraces, never where they could
cover the road. Lily pads and white flowers float in the top pool.

blender -b -P hq_bamboo.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
WATER_Y = -0.25
BED_Y = -1.6
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.55, "bloom_threshold": 0.72, "bloom_tint": (1.0, 0.98, 0.85),
    "contrast": 1.2, "pivot": 0.35, "saturation": 0.72, "gain": 0.9, "vignette": 0.22,
    "shadow_col": "#14201a", "split": 0.3,
    "shafts": ((0.32, 0.03, 0.10), (0.47, 0.05, 0.07), (0.66, 0.025, 0.08)), "shaft_angle": 70,
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def mats():
    water = hq.pbr("pal_water", "#2a4a3a", rough=0.02, transmission=0.6, ior=1.33)
    nt = water.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.9
    nz.inputs["Detail"].default_value = 3.0
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.08
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    stalk = sc.leaf_mat("pal_bamboo", "#4e6b3a", "#6f8a45")
    bsdf = next(n for n in stalk.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 0.35
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.3
    return {
        "water": water,
        "bed": sc.stone_mat("pal_riverbed", "#3a4a30", "#4f5a3a", rough=0.9, scale=0.12, bump=0.2),
        "pebble": sc.stone_mat("pal_pebble", "#8a8c7c", "#5f6458", rough=0.7, scale=1.0),
        "stalk": stalk,
        "node": hq.pbr("pal_bamboo_dark", "#33502e", rough=0.4),
        "leaf": sc.leaf_mat("pal_bamboo_leaf", "#3d5a2e", "#5c7a3a"),
        "pad": sc.leaf_mat("pal_lily_pad", "#3f6a35", "#557f42"),
        "flower": hq.pbr("pal_flower", "#ffffff", rough=0.5, sheen=0.6, emit="#ffffff", emit_strength=0.15),
        "heart": hq.pbr("pal_flower_heart", "#ffe58a", rough=0.5),
    }


def stalk(M, base, height, radius, lean, rng):
    """One bamboo culm: a gently leaning tapered tube with node rings, leaves on the upper third."""
    gx, gz = base
    seg = rng.uniform(1.1, 1.6)
    n_nodes = int(height / seg)
    bm = bmesh.new()
    rings = []
    sides = 12
    for i in range(n_nodes + 1):
        t = i / n_nodes
        for bulge, dy in ((1.0, 0.0), (1.09, 0.04), (1.0, 0.09)) if 0 < i < n_nodes else ((1.0, 0.0),):
            y = WATER_Y - 1.4 + t * height + dy
            r = radius * (1 - 0.35 * t) * bulge
            cx = gx + lean[0] * (t ** 1.5) * height
            cz = gz + lean[1] * (t ** 1.5) * height
            ring = [bm.verts.new(g2b(cx + math.cos(k / sides * math.tau) * r, y, cz + math.sin(k / sides * math.tau) * r))
                    for k in range(sides)]
            rings.append(ring)
    for ra, rb in zip(rings, rings[1:]):
        for k in range(sides):
            bm.faces.new((ra[k], ra[(k + 1) % sides], rb[(k + 1) % sides], rb[k]))
    o = hq.mesh_obj("bamboo", bm, [M["stalk"]], smooth=True)
    # Leaf sprays: small hidden emitters along the upper part.
    tops = []
    for j in range(rng.randint(5, 8)):
        t = rng.uniform(0.72, 1.0)
        y = WATER_Y - 1.4 + t * height
        cx = gx + lean[0] * (t ** 1.5) * height
        cz = gz + lean[1] * (t ** 1.5) * height
        a = rng.uniform(0, math.tau)
        off = rng.uniform(0.6, 1.8)
        c = g2b(cx + math.cos(a) * off, y, cz + math.sin(a) * off)
        e = sc.rock("leafspray", c, rng.uniform(0.6, 1.0), M["leaf"], rng, squash=(1.4, 1.0, 0.5), detail=2)
        e.show_instancer_for_render = False
        sc.leafy(e, sc.leaf_card(M["leaf"], width=0.09), 45, 1.3)
        tops.append(e)
    return o


def lily(M, center, r, rng, flower=False):
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, segments=24, radius=r)
    notch = rng.uniform(0, math.tau)
    for v in bm.verts:
        a = math.atan2(v.co.y, v.co.x)
        d = (a - notch + math.pi) % math.tau - math.pi
        if abs(d) < 0.25 and v.co.length > 0.01:
            v.co *= 0.2
    o = hq.mesh_obj("lilypad", bm, [M["pad"]], smooth=True)
    o.location = center
    if flower:
        for k in range(8):
            a = k / 8 * math.tau
            p = sc.rock("petal", center + Vector((math.cos(a) * r * 0.25, math.sin(a) * r * 0.25, r * 0.18)), r * 0.2,
                        M["flower"], rng, squash=(1.6, 0.7, 0.45), detail=2, strength=0.05)
            p.rotation_euler = (0.0, -0.6, a)
        sc.rock("heart", center + Vector((0, 0, r * 0.22)), r * 0.1, M["heart"], rng, detail=2, strength=0.1)
    return o


def terrace_mat():
    """Flat faces are still water (glossy teal, faint ripples); risers are mossy stone."""
    m = hq.pbr("pal_terrace", "#46553f", rough=0.8)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Normal"], sep.inputs[0])
    flat = nt.nodes.new("ShaderNodeMapRange")
    flat.inputs["From Min"].default_value = 0.93
    flat.inputs["From Max"].default_value = 0.985
    nt.links.new(sep.outputs["Z"], flat.inputs["Value"])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.6
    nt.links.new(geo.outputs["Position"], nz.inputs["Vector"])
    stone = nt.nodes.new("ShaderNodeMix")
    stone.data_type = "RGBA"
    stone.inputs["A"].default_value = lp.hex_rgba("#3f5a35")
    stone.inputs["B"].default_value = lp.hex_rgba("#6a705c")
    nt.links.new(nz.outputs["Fac"], stone.inputs["Factor"])
    col = nt.nodes.new("ShaderNodeMix")
    col.data_type = "RGBA"
    nt.links.new(flat.outputs[0], col.inputs["Factor"])
    nt.links.new(stone.outputs["Result"], col.inputs["A"])
    col.inputs["B"].default_value = lp.hex_rgba("#2f5a48")
    nt.links.new(col.outputs["Result"], bsdf.inputs["Base Color"])
    rough = nt.nodes.new("ShaderNodeMapRange")
    rough.inputs["To Min"].default_value = 0.85
    rough.inputs["To Max"].default_value = 0.03
    nt.links.new(flat.outputs[0], rough.inputs["Value"])
    nt.links.new(rough.outputs[0], bsdf.inputs["Roughness"])
    if "Coat Weight" in bsdf.inputs:
        nt.links.new(flat.outputs[0], bsdf.inputs["Coat Weight"])
    rip = nt.nodes.new("ShaderNodeTexNoise")
    rip.inputs["Scale"].default_value = 1.5
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.06
    nt.links.new(geo.outputs["Position"], rip.inputs["Vector"])
    nt.links.new(rip.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    bpy.context.scene.cycles.volume_bounces = 1
    bpy.context.scene.cycles.volume_step_rate = 4.0
    rng = random.Random(49)
    M = mats()
    M["terrace"] = terrace_mat()
    M["cloud"] = sc.vol_cloud_mat(emission=0.35, density=1.6)
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)
    samples = sc.road_samples(pts)

    STEP, RUN = 6.0, 8.5
    cx, cz = rel(head, 20, 0)
    g = sc.ground("terraces", M["terrace"], (cx, cz), 400, -0.3, amp=0.0, res=340)
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    floors = []
    for v in g.data.vertices:
        gx, gz = v.co.x, -v.co.y
        d = sc.dist_to_path(pts, gx, gz) + 2.5 * math.sin(gx * 0.08 + ph[0]) * math.cos(gz * 0.07 + ph[1])
        t = max(0.0, (d - 10.0) / RUN)
        k = math.floor(t)
        f = t - k
        e = min(1.0, max(0.0, (f - 0.82) / 0.18))
        e = e * e * (3 - 2 * e)
        y = -0.3 - STEP * min(9, k + e)
        v.co.z = y
        if f < 0.7 and k < 9:
            floors.append((gx, gz, y, k))
    g.data.update()

    # Bamboo prototypes, instanced in groves on the terraces.
    protos = [sc.proto(lambda h=h: stalk(M, (0.0, 0.0), h, 0.32 * h / 20, (0.0, 0.0), rng)) for h in (14.0, 20.0, 26.0)]
    heights = (14.0, 20.0, 26.0)
    taken = set()
    n = 0
    for _ in range(40000):
        if n >= 1400:
            break
        gx, gz, y, k = rng.choice(floors)
        al, la = to_along_lat(gx, gz)
        if abs(al - head[0] - 20) > 70 or abs(la - head[1]) > 65:
            continue
        grove = math.sin(gx * 0.09 + ph[2]) + math.cos(gz * 0.08 + ph[3])
        if grove < (0.3 if k > 0 else 0.9):
            continue
        cell = (round(gx / 2.2), round(gz / 2.2))
        if cell in taken:
            continue
        if k == 0 and sc.dist_to_path(pts, gx, gz) < 4.0:
            continue
        j = rng.randrange(3)
        s = rng.uniform(0.85, 1.15)
        top = y + heights[j] * s
        if top > -0.5 and sc.hides_road(samples, gx, gz, top, 2.6 * s):
            continue
        taken.add(cell)
        e = sc.instance(protos[j], g2b(gx, y - (WATER_Y - 1.4) + 0.2, gz), s, rng.uniform(0, math.tau))
        e.rotation_euler = (rng.uniform(-0.04, 0.04), rng.uniform(-0.04, 0.04), rng.uniform(0, math.tau))
        n += 1
    print("BAMBOO", n)

    # Lily pads and white flowers in the top pool, off the road.
    for _ in range(60):
        gx, gz = rel(head, rng.uniform(-28, 26), rng.uniform(-9, 9))
        d = sc.dist_to_path(pts, gx, gz)
        if d < 1.8 or d > 8:
            continue
        lily(M, g2b(gx, -0.27, gz), rng.uniform(0.35, 0.8), rng, flower=rng.random() < 0.35)

    for _ in range(7):
        da, dl = rng.uniform(-10, 80), rng.choice((-1, 1)) * rng.uniform(25, 60)
        gx, gz = rel(head, da, dl)
        sc.vol_cloud(rng, g2b(gx, rng.uniform(-42, -28), gz), rng.uniform(9, 14), M["cloud"], flat=0.4)
    sc.motes(rng, 70, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 10),
             color="#f4fff0", strength=7.0)
    sc.sky_and_sun(sky="#5f7a62", sky_strength=0.6, sun="#fff1c8", sun_energy=4.0, toward=(0.3, 1.0), elevation=58)
    sc.height_fog("#3e5440", -10.0, -58.0, max_f=0.5)
    sc.save_and_render("bamboo", target, LOOK, wide_scale=110.0)


if __name__ == "__main__":
    main()
