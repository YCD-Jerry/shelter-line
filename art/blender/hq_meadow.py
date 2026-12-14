"""Drop 2 "meadow" (bars 33-48), high quality, v2 "grand": highland meadow, stone pillars, the giant swing tree.

The road runs along the crest of a long grassy ridge (real grass blades and flowers). The land
falls away on both sides in steep green slopes, with bare rock where it is steepest, down to a
lake 60 m below. White limestone pillars with grassy tops rise out of the valley. On a hilltop
up-screen stands a giant tree with a swing hanging from one huge limb. Clouds drift in the valley.

blender -b -P hq_meadow.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES, HQ_GRASS)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import at, g2b  # noqa: E402

HEAD_AT = 24.0
TOP_Y = -0.4
LAKE_Y = -56.0
SKY = "#9cc8f2"
H = math.sqrt(0.5)
GRASS = int(os.environ.get("HQ_GRASS", "420000"))

LOOK = {
    "bloom": 0.6, "bloom_threshold": 0.82, "bloom_tint": (1.0, 0.97, 0.9),
    "haze": "#d2ecfb", "haze_from": 0.4, "haze_max": 0.28,
    "shadow_tint": (0.86, 0.92, 1.0), "vignette": 0.07, "saturation": 1.35,
    "shafts": ((0.28, 0.04, 0.08), (0.46, 0.06, 0.06), (0.66, 0.03, 0.07)),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def hillside_mat():
    """Grass in soft light/dark patches, bare pale rock where the slope is steep."""
    m = hq.pbr("pal_grass_dark", "#7cbf63", rough=0.9, sheen=0.3)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.03
    nz.inputs["Detail"].default_value = 4.0
    nt.links.new(geo.outputs["Position"], nz.inputs["Vector"])
    grass = nt.nodes.new("ShaderNodeMix")
    grass.data_type = "RGBA"
    grass.inputs["A"].default_value = lp.hex_rgba("#4c9a43")
    grass.inputs["B"].default_value = lp.hex_rgba("#93cc66")
    nt.links.new(nz.outputs["Fac"], grass.inputs["Factor"])
    # Fine speckle so the turf under the blades reads as grass, not paint.
    fine = nt.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 2.2
    fine.inputs["Detail"].default_value = 6.0
    nt.links.new(geo.outputs["Position"], fine.inputs["Vector"])
    speck = nt.nodes.new("ShaderNodeMix")
    speck.data_type = "RGBA"
    speck.blend_type = "OVERLAY"
    speck.inputs["Factor"].default_value = 0.55
    nt.links.new(grass.outputs["Result"], speck.inputs["A"])
    nt.links.new(fine.outputs["Fac"], speck.inputs["B"])
    grass = speck
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Normal"], sep.inputs[0])
    steep = nt.nodes.new("ShaderNodeMapRange")
    steep.inputs["From Min"].default_value = 0.42
    steep.inputs["From Max"].default_value = 0.3
    nt.links.new(sep.outputs["Z"], steep.inputs["Value"])
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 0.4
    nt.links.new(geo.outputs["Position"], n2.inputs["Vector"])
    rock = nt.nodes.new("ShaderNodeMix")
    rock.data_type = "RGBA"
    rock.inputs["A"].default_value = lp.hex_rgba("#e9ddd0")
    rock.inputs["B"].default_value = lp.hex_rgba("#c9b9aa")
    nt.links.new(n2.outputs["Fac"], rock.inputs["Factor"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(steep.outputs[0], mix.inputs["Factor"])
    nt.links.new(grass.outputs["Result"], mix.inputs["A"])
    nt.links.new(rock.outputs["Result"], mix.inputs["B"])
    # Lower slopes: patchwork flower fields in long coloured stripes.
    stripes = nt.nodes.new("ShaderNodeTexWave")
    stripes.wave_type = "BANDS"
    stripes.bands_direction = "X"
    stripes.wave_profile = "SAW"
    stripes.inputs["Scale"].default_value = 0.035
    stripes.inputs["Distortion"].default_value = 2.5
    stripes.inputs["Detail"].default_value = 1.0
    rot = nt.nodes.new("ShaderNodeVectorRotate")
    rot.rotation_type = "Z_AXIS"
    rot.inputs["Angle"].default_value = 0.6
    nt.links.new(geo.outputs["Position"], rot.inputs["Vector"])
    nt.links.new(rot.outputs["Vector"], stripes.inputs["Vector"])
    pal = nt.nodes.new("ShaderNodeValToRGB")
    pal.color_ramp.interpolation = "CONSTANT"
    cols = ["#9b7fd6", "#7cbf63", "#ffd84a", "#f49ac0", "#7cbf63", "#b48ae0", "#ff9f6a", "#a9d97a"]
    els = pal.color_ramp.elements
    while len(els) < len(cols):
        els.new(0.5)
    for i, c in enumerate(cols):
        els[i].position = i / len(cols)
        els[i].color = lp.hex_rgba(c)
    nt.links.new(stripes.outputs["Fac"], pal.inputs["Fac"])
    zr = nt.nodes.new("ShaderNodeMapRange")
    zr.inputs["From Min"].default_value = -9.0
    zr.inputs["From Max"].default_value = -14.0
    sepp = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sepp.inputs[0])
    nt.links.new(sepp.outputs["Z"], zr.inputs["Value"])
    flat = nt.nodes.new("ShaderNodeMapRange")
    flat.inputs["From Min"].default_value = 0.45
    flat.inputs["From Max"].default_value = 0.6
    nt.links.new(sep.outputs["Z"], flat.inputs["Value"])
    fm = nt.nodes.new("ShaderNodeMath")
    fm.operation = "MULTIPLY"
    nt.links.new(zr.outputs[0], fm.inputs[0])
    nt.links.new(flat.outputs[0], fm.inputs[1])
    fields = nt.nodes.new("ShaderNodeMix")
    fields.data_type = "RGBA"
    nt.links.new(fm.outputs[0], fields.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], fields.inputs["A"])
    nt.links.new(pal.outputs["Color"], fields.inputs["B"])
    nt.links.new(fields.outputs["Result"], bsdf.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.35
    nt.links.new(fine.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def mats():
    return {
        "ground": hillside_mat(),
        "blade": sc.grass_mat("pal_grass_light", "#468f40", "#bde391", "#dcee9a"),
        "stone": sc.strata_mat("pal_stone", ["#e6cdb9", "#f0dccb", "#f7e9dc", "#e2c6b0", "#eadacb"], scale=0.1,
                               distortion=0.6),
        "stone_top": sc.stone_mat("pal_stone_moss", "#8cc46c", "#74b05c", rough=0.9, scale=0.3),
        "leaf": sc.leaf_mat("pal_leaf", "#3f9a55", "#7cc35e"),
        "bark": hq.pbr("pal_bark", "#9b7b68", rough=0.8),
        "rope": hq.pbr("pal_rope", "#e9dcc4", rough=0.9),
        "seat": hq.pbr("pal_seat", "#c99a72", rough=0.6),
        "petal_w": hq.pbr("pal_flower_white", "#ffffff", rough=0.6, sheen=0.5),
        "petal_y": hq.pbr("pal_flower_yellow", "#ffe07a", rough=0.6, sheen=0.5),
        "petal_p": hq.pbr("pal_flower_pink", "#ffb3cf", rough=0.6, sheen=0.5),
        "heart": hq.pbr("pal_flower_heart", "#f6c453", rough=0.6),
        "lake": hq.pbr("pal_lake", "#5cc6d6", rough=0.05, transmission=0.5, ior=1.33),
        "cloud": sc.vol_cloud_mat(emission=0.3, density=2.0),
    }


def terrain(M, pts, head, hills):
    """Ridge along the road falling to the lake; hills are (gx, gz, height, radius) bumps."""
    cx, cz = rel(head, 20, 0)
    g = sc.ground("highland", M["ground"], (cx, cz), 420, TOP_Y, amp=0.0, res=300)
    rnd = random.Random(8)
    ph = [rnd.uniform(0, 6.28) for _ in range(6)]
    for v in g.data.vertices:
        gx, gz = v.co.x, -v.co.y
        d = sc.dist_to_path(pts, gx, gz)
        drop = min(62.0, 0.13 * max(0.0, d - 2.8) ** 1.85 + 0.004 * max(0.0, d - 13.0) ** 3.0)
        roll = (3.5 * math.sin(gx * 0.06 + ph[0]) * math.cos(gz * 0.05 + ph[1])
                + 1.5 * math.sin(gx * 0.17 + gz * 0.13 + ph[2])) * min(1.0, max(0.0, (d - 4) / 14))
        y = TOP_Y - drop + roll
        for hx, hz, hh, hr in hills:
            r = math.hypot(gx - hx, gz - hz)
            y = max(y, TOP_Y + hh - 6.0 * min(1.0, r / hr) ** 2 - max(0.0, r - hr) * 1.4)
        v.co.z = max(y, LAKE_Y - 6)
    g.data.update()
    for p in g.data.polygons:
        p.use_smooth = True
    return g


def swing(M, top, drop, width=2.6):
    for s in (-1, 1):
        a = top + g2b(s * width / 2 * H, 0, s * width / 2 * -H)
        b = a + g2b(0, -drop, 0)
        hq.tube_curve("rope", [tuple(a), tuple(b)], 0.06, M["rope"])
    seat_c = top + g2b(0, -drop - 0.1, 0)
    seat = hq.rounded_box("seat", (width + 0.5, 0.8, 0.16), seat_c, 0.06, M["seat"])
    seat.rotation_euler = (0, 0, math.radians(45))


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    bpy.context.scene.cycles.volume_bounces = 1
    bpy.context.scene.cycles.volume_step_rate = 4.0
    rng = random.Random(33)
    M = mats()
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # The tree hill, up-screen right; two lesser hills.
    th_x, th_z = rel(head, 14.0, 26.0)
    hills = [(th_x, th_z, 4.0, 16.0), (*rel(head, -30.0, 30.0), -8.0, 14.0), (*rel(head, 55.0, -30.0), -4.0, 18.0)]
    ground = terrain(M, pts, head, hills)
    bpy.ops.mesh.primitive_plane_add(size=600, location=g2b(hx, LAKE_Y, hz))
    bpy.context.active_object.data.materials.append(M["lake"])

    # Grass blades and flowers on the upper slopes, never on the road.
    vg = ground.vertex_groups.new(name="grass")
    vf = ground.vertex_groups.new(name="flowers")
    for v in ground.data.vertices:
        gx, gz = v.co.x, -v.co.y
        if v.co.z < -30:
            continue
        d = sc.dist_to_path(pts, gx, gz)
        r = math.hypot(gx - hx, gz - hz)
        if r > 75:
            continue
        w = min(1.0, max(0.0, (d - 1.35) / 1.3)) * min(1.0, (v.co.z + 30) / 8)
        if w > 0:
            vg.add([v.index], w, "REPLACE")
        wf = min(1.0, max(0.0, (d - 2.2) / 3.0)) * min(1.0, (v.co.z + 30) / 8)
        if wf > 0:
            vf.add([v.index], wf, "REPLACE")
    sc.scatter(ground, sc.blade_card(M["blade"]), GRASS // 7, 0.8, size_random=0.7, tilt=0.4, group="grass", seed=2,
               children=7, child_radius=0.75)
    for k, key in enumerate(("petal_w", "petal_y", "petal_p")):
        card = sc.flower_card(M[key], M["heart"], name="flower_" + key)
        sc.scatter(ground, card, 2600, 0.75, size_random=0.35, tilt=0.15, group="flowers", seed=10 + k)

    # Limestone pillars rising out of the valley.
    placed, tries = [], 0
    while len(placed) < 22 and tries < 2500:
        tries += 1
        da, dl = rng.uniform(-45, 100), rng.choice((-1, 1)) * rng.uniform(22, 75)
        R = rng.uniform(4, 10)
        gx, gz = rel(head, da, dl)
        if sc.dist_to_path(pts, gx, gz) < R + 22:
            continue
        if any(math.hypot(gx - p[0], gz - p[1]) < (R + p[2]) * 1.1 + 3 for p in placed):
            continue
        if any(math.hypot(gx - h[0], gz - h[1]) < h[3] + R + 6 for h in hills):
            continue
        top = rng.uniform(-40, 18)
        if top > -1 and sc.hides_road(samples, gx, gz, top, R * 1.3):
            top = rng.uniform(-40, -10)
        p = sc.mesa("pillar", (gx, gz), LAKE_Y - 8, R, top - LAKE_Y + 8, M["stone"], rng, layers=rng.randint(5, 9),
                    n=80, top_mat=M["stone_top"], bevel=0)
        sc.roughen(p, voxel=max(0.6, R / 14), strength=R * 0.07, noise_scale=R * 0.3)
        placed.append((gx, gz, R))
        for _ in range(rng.randint(2, 5)):
            a2, r2 = rng.uniform(0, math.tau), R * 0.55 * math.sqrt(rng.random())
            bx, bz = gx + math.cos(a2) * r2, gz + math.sin(a2) * r2
            sz = rng.uniform(0.8, 1.8)
            if top + sz < 0 or not sc.hides_road(samples, bx, bz, top + sz * 1.4, sz):
                sc.bush("summit_bush", g2b(bx, top + sz * 0.25, bz), sz, M["leaf"], rng)
    print("PILLARS", len(placed), tries)

    # The giant swing tree on its hill.
    tree_base = TOP_Y + 4.0
    sc.big_tree("giant_tree", (th_x, th_z), tree_base - 0.5, 42.0, M["bark"], M["leaf"], rng, spread=1.15, clumps=230)
    limb_from = g2b(th_x, tree_base + 13.0, th_z)
    toward = g2b(H, 0, -H).normalized()
    limb_to = limb_from + toward * 11.0 + g2b(0, 1.5, 0)
    limb = hq.tube_curve("swing_limb", [tuple(limb_from), tuple((limb_from + limb_to) / 2 + g2b(0, 1.2, 0)),
                                        tuple(limb_to)], 0.9, M["bark"])
    for p, r in zip(limb.data.splines[0].points, (1.0, 0.7, 0.45)):
        p.radius = r
    swing(M, limb_from + toward * 8.5 + g2b(0, 1.6, 0), 11.5)

    # Waterfalls pouring off the ridge flanks into the lake, mist at their feet.
    wmat = sc.waterfall_mat()
    for da, side in ((-12, 1), (6, -1), (22, 1), (-26, -1)):
        x, z = sc.point_at(pts, max(1.0, HEAD_AT + da * 1.41))
        a, l = to_along_lat(x, z)
        gx, gz = at(a, l + side * 19.0)
        y0 = TOP_Y - min(62.0, 0.13 * 16.2 ** 1.85 + 0.004 * 6.0 ** 3.0) + 0.3
        ox, oz = at(0, side)
        sc.waterfall("waterfall", (gx, gz), y0, LAKE_Y, rng.uniform(2.5, 4.0), (ox, oz), wmat)
        mx, mz = at(a, l + side * 35.0)
        sc.vol_cloud(rng, g2b(mx, LAKE_Y + 2, mz), 6.0, M["cloud"], flat=0.35)
    for _ in range(6):
        da, dl = rng.uniform(-10, 80), rng.choice((-1, 1)) * rng.uniform(25, 60)
        gx, gz = rel(head, da, dl)
        sc.vol_cloud(rng, g2b(gx, rng.uniform(-40, -26), gz), rng.uniform(8, 13), M["cloud"], flat=0.45)
    sc.motes(rng, 50, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(1, 12),
             color="#fffbe6", strength=6.0)
    sc.sky_and_sun(sky=SKY, sky_strength=1.0, sun="#ffe2b8", sun_energy=5.5, toward=(0.15, 1.0), elevation=24)
    sc.height_fog("#a9d0f2", -14.0, LAKE_Y - 4, max_f=0.45)
    sc.save_and_render("meadow", target, LOOK, wide_scale=110.0)


main()
