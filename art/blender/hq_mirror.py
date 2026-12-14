"""Outro "launch" part 3 (after the slow-down), high quality: the sky mirror.

A still, mirror-like salt lake. The clouds are above the top of the frame, so the ground the line
walks on is full of their reflections. A small grassy islet with one young tree sits off the
road. Volumetric cumulus.

blender -b -P hq_mirror.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
MIRROR_Y = -0.3
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.7, "bloom_threshold": 0.82, "bloom_tint": (0.95, 0.98, 1.0),
    "haze": "#dff2ff", "haze_from": 0.4, "haze_max": 0.3,
    "shadow_tint": (0.9, 0.94, 1.0), "vignette": 0.06, "saturation": 1.35, "shafts": (),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def cloud_volume_mat():
    m = bpy.data.materials.new("pal_cloud_volume")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Color"].default_value = (1, 1, 1, 1)
    vol.inputs["Anisotropy"].default_value = 0.2
    vol.inputs["Emission Strength"].default_value = 0.55
    vol.inputs["Emission Color"].default_value = (1.0, 0.98, 0.97, 1)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.18
    nz.inputs["Detail"].default_value = 6.0
    nz.inputs["Roughness"].default_value = 0.6
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.45
    mr.inputs["From Max"].default_value = 0.7
    mr.inputs["To Max"].default_value = 1.6
    nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], vol.inputs["Density"])
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    return m


def cloud(rng, center, size, mat):
    mb = bpy.data.metaballs.new("cloud")
    mb.resolution = size * 0.12
    mb.render_resolution = size * 0.1
    for _ in range(18):
        e = mb.elements.new()
        e.co = (rng.uniform(-1, 1) * size, rng.uniform(-1, 1) * size * 0.6, abs(rng.gauss(0, 0.4)) * size * 0.7)
        e.radius = size * rng.uniform(0.35, 0.6)
    o = hq.link(bpy.data.objects.new("cloud", mb))
    o.location = center
    mb.materials.append(mat)
    return o


def salt_mirror_mat():
    """Uyuni: a still sheet of water (mirror) broken by patches of dry salt crust, whose
    honeycomb ridges show where the water has gone."""
    m = bpy.data.materials.new("pal_salt_mirror")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    glossy = nt.nodes.new("ShaderNodeBsdfGlossy")
    glossy.inputs["Color"].default_value = lp.hex_rgba("#eef6ff")
    glossy.inputs["Roughness"].default_value = 0.015
    salt = nt.nodes.new("ShaderNodeBsdfPrincipled")
    salt.inputs["Roughness"].default_value = 0.95
    if "Specular IOR Level" in salt.inputs:
        salt.inputs["Specular IOR Level"].default_value = 0.1
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    mask_n = nt.nodes.new("ShaderNodeTexNoise")
    mask_n.inputs["Scale"].default_value = 0.05
    mask_n.inputs["Detail"].default_value = 3.0
    nt.links.new(geo.outputs["Position"], mask_n.inputs["Vector"])
    mask = nt.nodes.new("ShaderNodeMapRange")
    mask.inputs["From Min"].default_value = 0.645
    mask.inputs["From Max"].default_value = 0.655
    nt.links.new(mask_n.outputs["Fac"], mask.inputs["Value"])
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = 0.55
    nt.links.new(geo.outputs["Position"], vor.inputs["Vector"])
    ridge = nt.nodes.new("ShaderNodeMapRange")
    ridge.inputs["From Min"].default_value = 0.0
    ridge.inputs["From Max"].default_value = 0.08
    ridge.inputs["To Min"].default_value = 1.0
    ridge.inputs["To Max"].default_value = 0.0
    nt.links.new(vor.outputs["Distance"], ridge.inputs["Value"])
    col = nt.nodes.new("ShaderNodeMix")
    col.data_type = "RGBA"
    col.inputs["A"].default_value = lp.hex_rgba("#f1edf4")
    col.inputs["B"].default_value = lp.hex_rgba("#ffffff")
    nt.links.new(ridge.outputs[0], col.inputs["Factor"])
    nt.links.new(col.outputs["Result"], salt.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.6
    bp.inputs["Distance"].default_value = 0.05
    nt.links.new(ridge.outputs[0], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], salt.inputs["Normal"])
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(mask.outputs[0], mix.inputs[0])
    nt.links.new(glossy.outputs[0], mix.inputs[1])
    nt.links.new(salt.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def islet(M, rng, pts, gx, gz, size, tree_h, seed):
    isl = sc.rock("islet", g2b(gx, MIRROR_Y - 0.3, gz), size * 0.82, M["islet"], rng, squash=(1.2, 1.0, 0.3), detail=4,
                  strength=0.12, flat_top=True)
    top = sc.ground("islet_grass", M["grass_g"], (gx, gz), size * 2.4, MIRROR_Y + 0.15 * size, amp=0.0, res=40)
    rx, rz = size * 1.17, size * 0.95
    for v in top.data.vertices:
        d = math.hypot((v.co.x - gx) / rx, (-v.co.y - gz) / rz)
        v.co.z -= max(0.0, d - 0.55) * 0.4 * size
    top.data.update()
    vg = top.vertex_groups.new(name="g")
    for v in top.data.vertices:
        d = math.hypot((v.co.x - gx) / rx, (-v.co.y - gz) / rz)
        if d < 0.9:
            vg.add([v.index], 1.0, "REPLACE")
    sc.scatter(top, sc.blade_card(M["blade"]), int(200 * size * size), 0.6, size_random=0.6, tilt=0.3, group="g",
               seed=seed, children=5, child_radius=0.25)
    if tree_h:
        sc.big_tree("tree", (gx + 0.1 * size, gz - 0.08 * size), MIRROR_Y + 0.14 * size, tree_h, M["bark"],
                    rng.choice((M["leaf"], M["leaf_pink"])), rng, spread=1.0, clumps=int(10 * tree_h))
    return isl


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    sc_ = bpy.context.scene
    sc_.cycles.volume_bounces = 1
    sc_.cycles.volume_step_rate = 4.0
    rng = random.Random(110)
    M = {
        "mirror": salt_mirror_mat(),
        "islet": sc.stone_mat("pal_islet_soil", "#c9b08a", "#a78d6c", rough=0.9, scale=0.5),
        "grass_g": sc.stone_mat("pal_islet_grass", "#77c84f", "#62b043", rough=0.9, scale=0.3),
        "blade": sc.grass_mat("pal_islet_blade", "#4f9a40", "#9cdc6a", "#c9ea7a"),
        "leaf": sc.leaf_mat("pal_leaf", "#4fae58", "#8fd06a"),
        "leaf_pink": sc.leaf_mat("pal_leaf_pink", "#f5a3c0", "#ffd0df"),
        "bark": hq.pbr("pal_bark", "#8f6f5c", rough=0.8),
        "cloud": sc.vol_cloud_mat("pal_cloud_volume", emission=0.4, density=2.0, scale=0.2,
                                  color=lp.hex_rgba("#ffffff")),
    }
    em = next(n for n in M["cloud"].node_tree.nodes if n.type == "PRINCIPLED_VOLUME")
    em.inputs["Emission Color"].default_value = lp.hex_rgba("#fff0f0")
    # Erode the metaball hull harder so the cloud edges break into wisps instead of smooth blobs.
    er = next(n for n in M["cloud"].node_tree.nodes if n.type == "MAP_RANGE")
    er.inputs["From Min"].default_value = 0.5
    er.inputs["From Max"].default_value = 0.66
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    bpy.ops.mesh.primitive_plane_add(size=900, location=g2b(hx, MIRROR_Y, hz))
    bpy.context.active_object.data.materials.append(M["mirror"])

    # A chain of grassy islets, one close to the road with a young tree.
    for k, (da, dl, size, th) in enumerate(((4.0, 7.5, 3.6, 6.5), (26, -16, 2.6, 5.0), (-16, -20, 4.5, 8.0),
                                            (44, 20, 3.0, 0), (-30, 24, 5.5, 9.5), (62, -30, 4.0, 7.0),
                                            (-44, -42, 3.0, 0), (20, 46, 6.0, 10.5), (80, 40, 3.2, 5.5),
                                            (-6, 60, 2.4, 0), (40, -58, 5.0, 8.5))):
        gx, gz = rel(head, da, dl)
        while sc.dist_to_path(pts, gx, gz) < size * 1.4 + 1.5:
            gx, gz = gx - 0.5 * H * (1 if dl > 0 else -1), gz + 0.5 * H * (1 if dl > 0 else -1)
        islet(M, rng, pts, gx, gz, size, th, 4 + k)

    # Towering cumulus far above and up-screen: only their reflections are in frame. A cloud at
    # height h reflects 1.19*h further down-screen than it stands; keep the road lane mostly clear.
    placed = []
    for _ in range(3000):
        if len(placed) >= 17:
            break
        rda, dl = rng.uniform(-70, 75), rng.uniform(-95, 95)
        h = rng.uniform(28, 90)
        size = rng.uniform(9, 16) * (h / 55) ** 0.6
        rx, rz = rel(head, rda, dl)
        if min(sc.dist_to_path(pts, *rel(head, rda - k * size, dl)) for k in (0.0, 0.6, 1.2)) < size * 1.1 + 3:
            continue
        if any(math.hypot(rda - p[0], dl - p[1]) < (size + p[2]) * 0.8 for p in placed):
            continue
        placed.append((rda, dl, size))
        gx, gz = rel(head, rda + 1.19 * h, dl)
        sc.vol_cloud(rng, g2b(gx, h, gz), size, M["cloud"], n=30, flat=0.6)
        sc.vol_cloud(rng, g2b(gx + rng.uniform(-3, 3), h + size * 0.8, gz + rng.uniform(-3, 3)), size * 0.7, M["cloud"],
                     n=22, flat=0.75)
        sc.vol_cloud(rng, g2b(gx + rng.uniform(-2, 2), h + size * 1.45, gz), size * 0.45, M["cloud"], n=14, flat=0.8)
    print("CLOUDS", len(placed))

    sc.motes(rng, 40, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 8),
             color="#ffffff", strength=5.0)
    sc.sky_and_sun(sky="#8fbff5", sky_strength=1.15, sun="#ffd9b8", sun_energy=6.0, toward=(0.9, -0.4), elevation=22)
    sc.save_and_render("mirror", target, LOOK, wide_scale=110.0)


main()
