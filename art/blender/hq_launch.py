"""Outro "launch" part 1 (bars 89-95), high quality, "grand": the giant planet over the city at dusk.

The road runs along a grassy hill crest above a city spread over the plain 35 m below, its windows
lighting up at dusk. Beyond the city the land ends at a cliff edge, and behind it a giant
magenta-violet planet with swirling bands fills the sky, rim-lit by the low sun.

blender -b -P hq_launch.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402

import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
TOP_Y = -0.4
CITY_Y = -35.0
EDGE = 40.0            # along-distance (from the head) where the land ends
VARIANT = os.environ.get("HQ_VARIANT", "")   # "beam": the launch moment (the line rides a light beam up)
PAD_DA = 22.0          # along-distance of the launch pad from the head (beam variant)
H = math.sqrt(0.5)

LOOK = {   # 巨星压城: overcast, cold slate, muted (film 4:30 / 4:39)
    "bloom": 0.3, "bloom_threshold": 0.9, "bloom_tint": (1.0, 0.9, 0.95),
    "contrast": 1.1, "pivot": 0.4, "saturation": 1.0, "gain": 1.6, "vignette": 0.2,
    "shadow_col": "#1c1c2a", "split": 0.3,
} if VARIANT != "beam" else {   # launch: near-black teal night, one cyan beam (film 4:45)
    "bloom": 0.9, "bloom_threshold": 0.6, "bloom_tint": (0.75, 1.0, 0.95),
    "contrast": 1.2, "pivot": 0.3, "saturation": 1.1, "gain": 0.95, "vignette": 0.3,
    "shadow_col": "#06141c", "split": 0.45,
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def planet_mat():
    """Swirling bands (distorted wave texture along one axis), soft emission, bright rim."""
    m = bpy.data.materials.new("pal_planet")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Z"
    wave.inputs["Scale"].default_value = 0.022
    wave.inputs["Distortion"].default_value = 14.0
    wave.inputs["Detail"].default_value = 4.0
    wave.inputs["Detail Scale"].default_value = 0.6
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    cols = ["#1c1822", "#3a2834", "#6a3a44", "#8a6070", "#4a2c38", "#26202c"]
    while len(els) < len(cols):
        els.new(0.5)
    for i, c in enumerate(cols):
        els[i].position = i / (len(cols) - 1)
        els[i].color = lp.hex_rgba(c)
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.8
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.35
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.25
    rim = nt.nodes.new("ShaderNodeEmission")
    rim.inputs["Color"].default_value = lp.hex_rgba("#b8a8b8")
    rim.inputs["Strength"].default_value = 3.0
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 2.5
    nt.links.new(lw.outputs["Facing"], pw.inputs[0])
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(pw.outputs[0], mix.inputs[0])
    nt.links.new(bsdf.outputs[0], mix.inputs[1])
    nt.links.new(rim.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def building_mat(name, wall, lit=0.22):
    """Wall colour with a grid of windows; some windows glow warm (dusk)."""
    m = hq.pbr(name, wall, rough=0.6)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.0
    brick.inputs["Scale"].default_value = 0.9
    brick.inputs["Mortar Size"].default_value = 0.35
    brick.inputs["Brick Width"].default_value = 1.0
    brick.inputs["Row Height"].default_value = 1.0
    brick.inputs["Color1"].default_value = (1, 1, 1, 1)
    brick.inputs["Color2"].default_value = (0.2, 0.2, 0.2, 1)
    brick.inputs["Mortar"].default_value = (0, 0, 0, 1)
    sxyz = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sxyz.inputs[0])
    uadd = nt.nodes.new("ShaderNodeMath")
    nt.links.new(sxyz.outputs["X"], uadd.inputs[0])
    nt.links.new(sxyz.outputs["Y"], uadd.inputs[1])
    cxyz = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(uadd.outputs[0], cxyz.inputs["X"])
    nt.links.new(sxyz.outputs["Z"], cxyz.inputs["Y"])
    nt.links.new(cxyz.outputs[0], brick.inputs["Vector"])
    noise = nt.nodes.new("ShaderNodeTexWhiteNoise")
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    on = nt.nodes.new("ShaderNodeMath")
    on.operation = "LESS_THAN"
    on.inputs[1].default_value = lit
    nt.links.new(brick.outputs["Color"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Value"], on.inputs[0])
    win = nt.nodes.new("ShaderNodeMath")
    win.operation = "MULTIPLY"
    inv = nt.nodes.new("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    nt.links.new(brick.outputs["Fac"], inv.inputs[1])
    nt.links.new(inv.outputs[0], win.inputs[0])
    nt.links.new(on.outputs[0], win.inputs[1])
    e = nt.nodes.new("ShaderNodeMath")
    e.operation = "MULTIPLY"
    e.inputs[1].default_value = 3.0
    nt.links.new(win.outputs[0], e.inputs[0])
    nt.links.new(e.outputs[0], bsdf.inputs["Emission Strength"])
    bsdf.inputs["Emission Color"].default_value = lp.hex_rgba("#ffc879")
    return m


def building_proto(M, w, d, h, mat, roof):
    def build():
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x *= w
            v.co.y *= d
            v.co.z = (v.co.z + 0.5) * h
        o = hq.mesh_obj("bld", bm, [mat])
        hq.bevel(o, 0.15, 1, angle=False)
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co.x *= w * 0.6
            v.co.y *= d * 0.6
            v.co.z = h + (v.co.z + 0.5) * 1.2
        hq.mesh_obj("roof", bm, [roof])
    return sc.proto(build)


def launch_pad(rng, pts, head, samples):
    """Where the road ends: a white launch ring and a colossal cyan-white beam shooting into the sky,
    shock rings climbing it, light streaks rising around it."""
    s_ = 0.0
    while to_along_lat(*sc.point_at(pts, s_))[0] < head[0] + PAD_DA:
        s_ += 0.25
    gx, gz = sc.point_at(pts, s_)
    glow = "#8ff0e0"
    pad_m = hq.pbr("pal_pad", "#2c2840", rough=0.25, metal=0.6, coat=0.6)
    ring_m = hq.pbr("pal_beam_ring", "#ffffff", emit=glow, emit_strength=4.0)
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=6.2, depth=1.2, location=g2b(gx, -0.95, gz))
    pad = bpy.context.active_object
    pad.data.materials.append(pad_m)
    hq.bevel(pad, 0.3, 3)
    for r in (5.6, 4.2, 3.0):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.12, location=g2b(gx, -0.32, gz))
        t = bpy.context.active_object
        t.data.materials.append(ring_m)
        t.visible_shadow = False
    beam = sc.light_pillar(gx, gz, -0.3, height=600, radius=2.6, color=glow, strength=7.0)
    bpy.data.objects.remove(beam[-1])   # no glow pool: the pad is the landing
    # Shock rings climbing the beam.
    sr = bpy.data.materials.new("pal_beam_shock")
    sr.use_nodes = True
    nt = sr.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lp.hex_rgba(glow)
    em.inputs["Strength"].default_value = 2.5
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mx = nt.nodes.new("ShaderNodeMixShader")
    mx.inputs[0].default_value = 0.55
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs["Surface"])
    for k, (y, r) in enumerate(((14, 6.5), (30, 8.0), (52, 9.5), (80, 11.0))):
        bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=0.22 - 0.03 * k, major_segments=96,
                                         location=g2b(gx, y, gz))
        t = bpy.context.active_object
        t.data.materials.append(sr)
        t.visible_shadow = False
    # Streaks of light rising around the beam (never in front of the road).
    st_m = hq.pbr("pal_beam_streak", "#ffffff", emit=glow, emit_strength=3.0)
    made = 0
    for _ in range(4000):
        if made >= 220:
            break
        a, r = rng.uniform(0, math.tau), rng.uniform(4.5, 22)
        y = rng.uniform(0.5, 140)
        L = rng.uniform(2, 9)
        sx, sz = gx + math.cos(a) * r, gz + math.sin(a) * r
        if sc.hides_road(samples, sx, sz, y + L, 0.3):
            continue
        hq.tube_curve("streak", [tuple(g2b(sx, y, sz)), tuple(g2b(sx, y + L, sz))], rng.uniform(0.05, 0.12), st_m)
        made += 1
    ld = bpy.data.lights.new("beam_light", "POINT")
    ld.energy = 5000.0
    ld.color = lp.hex_rgba(glow)[:3]
    ld.shadow_soft_size = 3.0
    lo = hq.link(bpy.data.objects.new("beam_light", ld))
    lo.location = g2b(gx, 6.0, gz)
    print("STREAKS", made)


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(89)
    M = {
        "ground": sc.stone_mat("pal_dusk_grass", "#3f4a3a", "#333d30", rough=0.9, scale=0.05, bump=0.2),
        "plain": sc.stone_mat("pal_city_ground", "#5a5c66", "#4a4c56", rough=0.9, scale=0.02),
        "cliff": sc.strata_mat("pal_cliff", ["#3e3a44", "#4e4a54", "#5e5a62", "#46424c"], scale=0.12, distortion=0.8),
        "roof": hq.pbr("pal_roof", "#30323c", rough=0.6),
        "planet": planet_mat(),
    }
    walls = [building_mat(f"pal_city_{i}", c) for i, c in enumerate(("#7a7c88", "#9a9ca6", "#5f6270", "#8a8890", "#6f7a8c", "#8f8a84", "#7f8a88", "#a8a6a4"))]
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)
    road_until = None
    if VARIANT == "beam":
        # The road ends in the launch pad: find the path length where it reaches the pad.
        s_ = HEAD_AT
        while to_along_lat(*sc.point_at(pts, s_))[0] < head[0] + PAD_DA:
            s_ += 0.25
        road_until = s_
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, road_until=road_until, pts=pts)
    if VARIANT == "beam":
        samples = sc.road_samples(pts[:])
        samples = [p for p in samples if to_along_lat(*p)[0] < head[0] + PAD_DA]

    # Land: the hill crest under the road, falling to the city plain; it ends at a cliff edge.
    cx, cz = rel(head, 0, 0)
    g = sc.ground("land", M["ground"], (cx, cz), 300, TOP_Y, amp=0.0, res=260)
    for v in g.data.vertices:
        gx, gz = v.co.x, -v.co.y
        al, la = to_along_lat(gx, gz)
        d = sc.dist_to_path(pts, gx, gz)
        y = TOP_Y - min(-CITY_Y, 0.35 * max(0.0, d - 2.8) ** 1.75)
        y += 0.8 * math.sin(gx * 0.2) * math.cos(gz * 0.17) * min(1, d / 10)
        if al - head[0] > EDGE:
            y = -260.0
        v.co.z = y
    g.data.update()
    g.data.materials.append(M["cliff"])
    for p in g.data.polygons:
        p.use_smooth = True
        if p.normal.z < 0.45 and p.center.z < CITY_Y - 3:
            p.material_index = 1
    # Grass, shrubs and a few trees on the hill; warm lamps along the road.
    M["blade"] = sc.grass_mat("pal_grass_light", "#2f3a2c", "#5a6a4a", "#7a8060")
    M["leaf"] = sc.leaf_mat("pal_leaf", "#2f4a34", "#46604a")
    M["bark"] = hq.pbr("pal_bark", "#6a5048", rough=0.8)
    M["lamp_post"] = hq.pbr("pal_lamp_post", "#3a3550", rough=0.4, metal=0.6)
    M["lamp"] = hq.pbr("pal_lamp_glow", "#fff1d0", emit="#ffc879", emit_strength=12.0)
    vg = g.vertex_groups.new(name="grass")
    for v in g.data.vertices:
        if v.co.z < -14:
            continue
        gx, gz = v.co.x, -v.co.y
        d = sc.dist_to_path(pts, gx, gz)
        if math.hypot(gx - hx, gz - hz) > 60:
            continue
        w = min(1.0, max(0.0, (d - 1.35) / 1.3))
        if w > 0:
            vg.add([v.index], w, "REPLACE")
    sc.scatter(g, sc.blade_card(M["blade"]), 25000, 0.8, size_random=0.7, tilt=0.35, group="grass", seed=3,
               children=6, child_radius=0.35)
    for _ in range(40):
        da, dl = rng.uniform(-30, 35), rng.uniform(-14, 14)
        gx, gz = rel(head, da, dl)
        d = sc.dist_to_path(pts, gx, gz)
        if d < 3.0:
            continue
        y = TOP_Y - min(-CITY_Y, 0.35 * max(0.0, d - 2.8) ** 1.75)
        if rng.random() < 0.3 and d > 5:
            hgt = rng.uniform(5, 8)
            if not sc.hides_road(samples, gx, gz, y + hgt, hgt * 0.4):
                sc.big_tree("hill_tree", (gx, gz), y - 0.3, hgt, M["bark"], M["leaf"], rng, clumps=36)
        else:
            sz = rng.uniform(0.6, 1.3)
            sc.bush("hill_bush", g2b(gx, y + sz * 0.3, gz), sz, M["leaf"], rng)
    for k, s_ in enumerate(range(2, 60, 7)):
        x, z = sc.point_at(pts, s_)
        a, l = to_along_lat(x, z)
        side = 1 if k % 2 else -1
        gx, gz = at(a, l + side * 2.4)
        if sc.dist_to_path(pts, gx, gz) < 1.9:
            continue
        hq.tube_curve("lamp_post", [tuple(g2b(gx, -0.5, gz)), tuple(g2b(gx, 3.2, gz))], 0.07, M["lamp_post"])
        bulb = sc.rock("lamp", g2b(gx, 3.45, gz), 0.28, M["lamp"], rng, detail=2, strength=0.0)
        bulb.visible_shadow = False
        ld = bpy.data.lights.new("lamp", "POINT")
        ld.energy = 120
        ld.color = lp.hex_rgba("#ffc879")[:3]
        ld.shadow_soft_size = 0.3
        lo = hq.link(bpy.data.objects.new("lamp", ld))
        lo.location = g2b(gx, 3.45, gz)

    # City on the plain: instanced buildings, never above the road where they could cover it.
    protos = []
    for i in range(10):
        w, d, h = rng.uniform(1.5, 3.6), rng.uniform(1.5, 3.6), rng.choice((3, 4, 5, 6, 8, 10, 14))
        protos.append((building_proto(M, w, d, h, rng.choice(walls), M["roof"]), h, max(w, d)))
    n = 0
    for _ in range(30000):
        if n >= 1500:
            break
        da, dl = rng.uniform(-60, EDGE - 3), rng.uniform(-90, 90)
        gx, gz = rel(head, da, dl)
        dd = sc.dist_to_path(pts, gx, gz)
        floor = TOP_Y - min(-CITY_Y, 0.35 * max(0.0, dd - 2.8) ** 1.75)
        if floor > CITY_Y + 2:
            continue
        # Street grid: skip cells on the streets.
        if (gx % 14) < 3.2 or (gz % 14) < 3.2:
            continue
        pr, h, r = rng.choice(protos)
        s = rng.uniform(0.8, 1.25)
        if CITY_Y + h * s > -1 and sc.hides_road(samples, gx, gz, CITY_Y + h * s, r * s):
            continue
        sc.instance(pr, g2b(gx, CITY_Y - 0.3, gz), s, rng.choice((0, math.pi / 2)) + math.radians(-45))
        n += 1
    print("BUILDINGS", n)

    # The giant planet behind the land's edge.
    px, pz = rel(head, 150, 6)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=48, location=g2b(px, -98, pz))
    pl = bpy.context.active_object
    pl.data.materials.append(M["planet"])
    hq.smooth_shade(pl)
    pl.rotation_euler = (math.radians(20), math.radians(-25), 0)
    pl.visible_shadow = False

    sc.motes(rng, 60, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 12),
             color="#d8dce8", strength=3.0)
    if VARIANT == "beam":
        launch_pad(rng, pts, head, samples)
        sc.sky_and_sun(sky="#0c1a24", sky_strength=0.5, sun="#5a7a8a", sun_energy=0.5, sun_angle=2.0,
                       toward=(-0.6, 0.8), elevation=10)
    else:
        sc.sky_and_sun(sky="#5a5c70", sky_strength=0.85, sun="#c8c8d8", sun_energy=2.6, sun_angle=25.0,
                       toward=(-0.6, 0.8), elevation=14)
    sc.depth_fog("#0e1c26" if VARIANT == "beam" else "#62647a", hq.CAM_DIST + 10, hq.CAM_DIST + 90, max_f=0.5,
                 skip=("pal_road", "pal_line", "pal_mote", "pal_beam", "pal_planet"))
    sc.save_and_render("launchbeam" if VARIANT == "beam" else "launch", target, LOOK, wide_scale=110.0)


main()
