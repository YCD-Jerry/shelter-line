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


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    sc_ = bpy.context.scene
    sc_.cycles.volume_bounces = 2
    sc_.cycles.volume_step_rate = 4.0
    rng = random.Random(110)
    M = {
        "mirror": hq.pbr("pal_mirror", "#f4fbff", rough=0.02, metal=1.0),
        "islet": sc.stone_mat("pal_islet_soil", "#c9b08a", "#a78d6c", rough=0.9, scale=0.5),
        "grass_g": sc.stone_mat("pal_islet_grass", "#77c84f", "#62b043", rough=0.9, scale=0.3),
        "blade": sc.grass_mat("pal_islet_blade", "#4f9a40", "#9cdc6a", "#c9ea7a"),
        "leaf": sc.leaf_mat("pal_leaf", "#4fae58", "#8fd06a"),
        "bark": hq.pbr("pal_bark", "#8f6f5c", rough=0.8),
        "cloud": cloud_volume_mat(),
    }
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    bpy.ops.mesh.primitive_plane_add(size=400, location=g2b(hx, MIRROR_Y, hz))
    bpy.context.active_object.data.materials.append(M["mirror"])

    # Islet: a low rounded mound of soil with a grass top and one young tree.
    ix, iz = rel(head, 4.0, 7.5)
    while sc.dist_to_path(pts, ix, iz) < 5.0:
        iz += 0.4
        ix -= 0.4
    isl = sc.rock("islet", g2b(ix, MIRROR_Y - 0.3, iz), 3.6, M["islet"], rng, squash=(1.2, 1.0, 0.28), detail=4,
                  strength=0.12, flat_top=True)
    top = sc.ground("islet_grass", M["grass_g"], (ix, iz), 8.6, MIRROR_Y + 0.55, amp=0.0, res=40)
    for v in top.data.vertices:
        d = math.hypot((v.co.x - ix) / 4.2, (-v.co.y - iz) / 3.4)
        v.co.z -= max(0.0, d - 0.55) * 1.4
    top.data.update()
    vg = top.vertex_groups.new(name="g")
    for v in top.data.vertices:
        d = math.hypot((v.co.x - ix) / 4.2, (-v.co.y - iz) / 3.4)
        if d < 0.9:
            vg.add([v.index], 1.0, "REPLACE")
    sc.scatter(top, sc.blade_card(M["blade"]), 2500, 0.6, size_random=0.6, tilt=0.3, group="g", seed=4,
               children=5, child_radius=0.25)
    sc.big_tree("tree", (ix + 0.4, iz - 0.3), MIRROR_Y + 0.5, 6.5, M["bark"], M["leaf"], rng, spread=1.0, clumps=40)

    # Clouds above the frame; only their reflections are seen.
    # A cloud at height h shows its reflection where a ground object 1.19*h further down-screen would
    # be; keep those reflections beside the road so the white road always reads against blue.
    placed = 0
    for _ in range(400):
        if placed >= 16:
            break
        da, dl = rng.uniform(4, 50), rng.uniform(-34, 34)
        h, size = rng.uniform(16, 26), rng.uniform(4, 7)
        rx, rz = rel(head, da - 1.19 * h, dl)
        if sc.dist_to_path(pts, rx, rz) < size * 1.25 + 1.5:
            continue
        gx, gz = rel(head, da, dl)
        cloud(rng, g2b(gx, h, gz), size, M["cloud"])
        placed += 1

    sc.motes(rng, 40, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 8),
             color="#ffffff", strength=5.0)
    sc.sky_and_sun(sky="#8fd0ff", sky_strength=1.3, sun="#fff6e8", sun_energy=4.0, toward=(0.6, 0.8), elevation=50)
    sc.save_and_render("mirror", target, LOOK)


main()
