"""Verse 2 "bamboo" (bars 49-52), high quality: bamboo grove over still shallow water.

The road floats on clear shallow water; pebbles show through it. Bamboo is sparse near the road
and dense further out, and only stands where it can never cover the road on screen. Lily pads
and small white flowers float on the water; light comes through the leaves.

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
    "bloom": 0.7, "bloom_threshold": 0.8, "bloom_tint": (0.95, 1.0, 0.94),
    "haze": "#cdeee4", "haze_from": 0.5, "haze_max": 0.3,
    "shadow_tint": (0.82, 0.95, 0.95), "vignette": 0.08, "saturation": 1.4,
    "shafts": ((0.22, 0.03, 0.12), (0.36, 0.05, 0.09), (0.52, 0.025, 0.1), (0.7, 0.04, 0.07)),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def mats():
    water = hq.pbr("pal_water", "#8fe0d6", rough=0.02, transmission=0.97, ior=1.33)
    nt = water.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.9
    nz.inputs["Detail"].default_value = 3.0
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.08
    nt.links.new(nz.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    stalk = sc.leaf_mat("pal_bamboo", "#8fbf7a", "#a9cf6e")
    bsdf = next(n for n in stalk.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 0.35
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.3
    return {
        "water": water,
        "bed": sc.stone_mat("pal_riverbed", "#d9dcae", "#9fc08f", rough=0.9, scale=0.12, bump=0.2),
        "pebble": sc.stone_mat("pal_pebble", "#d8d6c8", "#a7aa9c", rough=0.7, scale=1.0),
        "stalk": stalk,
        "node": hq.pbr("pal_bamboo_dark", "#5f8f62", rough=0.4),
        "leaf": sc.leaf_mat("pal_bamboo_leaf", "#6fae5f", "#9ccc6a"),
        "pad": sc.leaf_mat("pal_lily_pad", "#6aa86a", "#86bd6e"),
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


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(49)
    M = mats()
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)
    samples = sc.road_samples(pts)

    # Water surface and the bed under it.
    bpy.ops.mesh.primitive_plane_add(size=300, location=g2b(hx, WATER_Y, hz))
    water = bpy.context.active_object
    water.data.materials.append(M["water"])
    water.visible_shadow = False
    sc.ground("bed", M["bed"], (hx, hz), 300, BED_Y, amp=0.4, freq=0.2, res=160, seed=4)
    for _ in range(140):
        gx, gz = rel(head, rng.uniform(-30, 30), rng.uniform(-16, 16))
        s = rng.uniform(0.12, 0.5)
        sc.rock("pebble", g2b(gx, BED_Y + s * 0.3, gz), s, M["pebble"], rng, squash=(1, 0.8, 0.55), detail=2)

    # Bamboo: sparse near the road, dense away from it, never covering the road.
    placed = 0
    tries = 0
    while placed < 110 and tries < 6000:
        tries += 1
        da, dl = rng.uniform(-34, 30), rng.uniform(-22, 22)
        gx, gz = rel(head, da, dl)
        d = sc.dist_to_path(pts, gx, gz)
        if d < 2.0 or rng.random() > min(1.0, (d - 1.5) / 7.0):
            continue
        hgt = rng.uniform(9, 22)
        lean = (rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05))
        if sc.hides_road(samples, gx, gz, hgt * 0.98 + WATER_Y - 1.4, 2.4):
            continue
        stalk(M, (gx, gz), hgt, rng.uniform(0.24, 0.4), lean, rng)
        placed += 1
    print("BAMBOO", placed, tries)

    # Lily pads and white flowers on the water, off the road.
    for _ in range(70):
        gx, gz = rel(head, rng.uniform(-28, 26), rng.uniform(-12, 12))
        if sc.dist_to_path(pts, gx, gz) < 1.8:
            continue
        lily(M, g2b(gx, WATER_Y + 0.02, gz), rng.uniform(0.35, 0.8), rng, flower=rng.random() < 0.35)

    sc.motes(rng, 70, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 10),
             color="#f4fff0", strength=7.0)
    sc.sky_and_sun(sky="#bfe6da", sky_strength=1.2, sun="#fff6e0", sun_energy=4.0, toward=(0.4, 0.9), elevation=55)
    sc.depth_fog("#cdeee4", hq.CAM_DIST + 4, hq.CAM_DIST + 45, max_f=0.55)
    sc.save_and_render("bamboo", target, LOOK)


main()
