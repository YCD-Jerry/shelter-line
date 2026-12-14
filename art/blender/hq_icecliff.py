"""Verse 2, part 2 (after the bamboo), high quality: the purple-night ice cliffs.

The road runs along the crest of a colossal faceted ice wall. On both sides the ice falls in
seracs and stepped cliffs to a frozen lake 70 m below that mirrors a violet night: a huge moon
(only its reflection is in frame), drifting snow, ice crystals glowing on the ledges.

blender -b -P hq_icecliff.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
H = math.sqrt(0.5)
LAKE_Y = -70.0

LOOK = {
    "bloom": 0.85, "bloom_threshold": 0.72, "bloom_tint": (0.95, 0.85, 1.0),
    "haze": "#c9b6ff", "haze_from": 0.45, "haze_max": 0.14,
    "shadow_tint": (0.86, 0.84, 1.0), "vignette": 0.14, "saturation": 1.3,
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def glacier_mat(name):
    """Faceted glacier ice: violet-blue bands in the walls, snow on flat tops, a cold inner glow
    on the edges that face away (Fresnel)."""
    m = hq.pbr(name, "#8f9cf4", rough=0.18)
    nt0 = m.node_tree
    b0 = next(n for n in nt0.nodes if n.type == "BSDF_PRINCIPLED")
    geo0 = nt0.nodes.new("ShaderNodeNewGeometry")
    nz = nt0.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 0.13
    nz.inputs["Detail"].default_value = 3.0
    nt0.links.new(geo0.outputs["Position"], nz.inputs["Vector"])
    ramp = nt0.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = lp.hex_rgba("#4a52c4")
    ramp.color_ramp.elements[1].color = lp.hex_rgba("#e9f2ff")
    ramp.color_ramp.elements.new(0.45).color = lp.hex_rgba("#9a8cf2")
    ramp.color_ramp.elements.new(0.7).color = lp.hex_rgba("#9fd6ff")
    nt0.links.new(nz.outputs["Fac"], ramp.inputs["Fac"])
    nt0.links.new(ramp.outputs["Color"], b0.inputs["Base Color"])
    fine = nt0.nodes.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value = 1.2
    fine.inputs["Detail"].default_value = 6.0
    nt0.links.new(geo0.outputs["Position"], fine.inputs["Vector"])
    bp = nt0.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.15
    nt0.links.new(fine.outputs["Fac"], bp.inputs["Height"])
    nt0.links.new(bp.outputs["Normal"], b0.inputs["Normal"])
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 0.18
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.6
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.25
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Normal"], sep.inputs[0])
    flat = nt.nodes.new("ShaderNodeMapRange")
    flat.inputs["From Min"].default_value = 0.72
    flat.inputs["From Max"].default_value = 0.85
    nt.links.new(sep.outputs["Z"], flat.inputs["Value"])
    base_link = next(l for l in nt.links if l.to_socket == bsdf.inputs["Base Color"])
    src = base_link.from_socket
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    nt.links.new(flat.outputs[0], mix.inputs["Factor"])
    nt.links.new(src, mix.inputs["A"])
    mix.inputs["B"].default_value = lp.hex_rgba("#f4f1ff")
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.3
    em = nt.nodes.new("ShaderNodeMath")
    em.operation = "MULTIPLY"
    em.inputs[1].default_value = 0.6
    nt.links.new(lw.outputs["Fresnel"], em.inputs[0])
    bsdf.inputs["Emission Color"].default_value = lp.hex_rgba("#b8a6ff")
    nt.links.new(em.outputs[0], bsdf.inputs["Emission Strength"])
    return m


def lake_mat():
    m = bpy.data.materials.new("pal_frozen_lake")
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = lp.hex_rgba("#2a1d4f")
    bsdf.inputs["Metallic"].default_value = 0.0
    bsdf.inputs["Roughness"].default_value = 0.03
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 1.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 1.0
    # Frost cracks.
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE"
    vor.inputs["Scale"].default_value = 0.035
    nt.links.new(geo.outputs["Position"], vor.inputs["Vector"])
    cr = nt.nodes.new("ShaderNodeMapRange")
    cr.inputs["From Min"].default_value = 0.0
    cr.inputs["From Max"].default_value = 0.012
    cr.inputs["To Min"].default_value = 1.0
    cr.inputs["To Max"].default_value = 0.0
    nt.links.new(vor.outputs["Distance"], cr.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = lp.hex_rgba("#2a1d4f")
    mix.inputs["B"].default_value = lp.hex_rgba("#6a5aa8")
    nt.links.new(cr.outputs[0], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    rr = nt.nodes.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value = 0.03
    rr.inputs["To Max"].default_value = 0.5
    nt.links.new(cr.outputs[0], rr.inputs["Value"])
    nt.links.new(rr.outputs[0], bsdf.inputs["Roughness"])
    return m


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(53)
    M = {"ice": glacier_mat("pal_glacier"), "lake": lake_mat(),
         "snow": sc.stone_mat("pal_snow_cap", "#f6f4ff", "#e4e0f6", rough=0.6, scale=0.8, bump=0.3),
         "icicle": hq.pbr("pal_icicle", "#dcd6ff", rough=0.05, transmission=0.5, emit="#b9a8ff", emit_strength=0.5),
         "crystal": hq.pbr("pal_ledge_crystal", "#efe9ff", rough=0.05, emit="#d0b8ff", emit_strength=4.0),
         "moon": hq.pbr("pal_moon", "#ffffff", emit="#fff3e6", emit_strength=6.0)}
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # The crest: stacked slabs following the path, wider as they go down, then faceted.
    layers = [(-0.36, -6, 1.6), (-6, -16, 3.2), (-16, -30, 5.5), (-30, -48, 8.5), (-48, LAKE_Y - 2, 12.0)]
    for i, (y1, y0, m_) in enumerate(layers):
        rects = []
        for a, b in zip(pts, pts[1:]):
            x0, x1 = sorted((a[0], b[0]))
            z0, z1 = sorted((a[1], b[1]))
            jit = rng.uniform(0, m_ * 0.25)
            rects.append((x0 - m_ - jit, x1 + m_ + jit, z0 - m_ - jit, z1 + m_ + jit))
        sc.union_slab(f"crest_{i}", rects, y0, y1, M["ice"], 0.2)
    crest = [o for o in bpy.data.objects if o.name.startswith("crest_")]
    for o in crest:
        o.select_set(True)
    bpy.context.view_layer.objects.active = crest[0]
    bpy.ops.object.join()
    cr = bpy.context.active_object
    sc.roughen(cr, voxel=0.9, strength=1.8, noise_scale=6.0, keep_above=-1.2, smooth=False)

    # Seracs and ice towers stepping down on both sides.
    placed, tries = [], 0
    while len(placed) < 34 and tries < 4000:
        tries += 1
        da, dl = rng.uniform(-60, 120), rng.choice((-1, 1)) * rng.uniform(14, 85)
        gx, gz = rel(head, da, dl)
        R = rng.uniform(5, 14)
        if sc.dist_to_path(pts, gx, gz) < R + 9:
            continue
        if any(math.hypot(gx - p[0], gz - p[1]) < R + p[2] + 1 for p in placed):
            continue
        top = rng.uniform(-40, -4) if abs(dl) < 40 else rng.uniform(-30, 12)
        if top > -1 and sc.hides_road(samples, gx, gz, top, R * 1.2):
            top = rng.uniform(-30, -8)
        t = sc.mesa("serac", (gx, gz), LAKE_Y - 2, R, top - LAKE_Y + 2, M["ice"], rng, layers=rng.randint(3, 6), n=11,
                    bevel=0)
        sc.roughen(t, voxel=max(0.6, R / 12), strength=R * 0.14, noise_scale=R * 0.16, smooth=False)
        placed.append((gx, gz, R))
        if rng.random() < 0.6:
            for _ in range(rng.randint(2, 5)):
                a, r = rng.uniform(0, math.tau), R * 0.5 * rng.random()
                cx, cz = gx + math.cos(a) * r, gz + math.sin(a) * r
                L = rng.uniform(2, 6)
                if top + L > -1 and sc.hides_road(samples, cx, cz, top + L, 1.0):
                    continue
                bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=rng.uniform(0.4, 1.0), radius2=0.0, depth=L,
                                                location=g2b(cx, top + L / 2 - 0.3, cz),
                                                rotation=(rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), 0))
                bpy.context.active_object.data.materials.append(M["crystal"])
    print("SERACS", len(placed), tries)

    # Icicles under the crest lip.
    ic = 0
    for _ in range(3000):
        if ic >= 260:
            break
        s = rng.uniform(0, 110)
        x, z = sc.point_at(pts, s)
        gx, gz = x + rng.uniform(-3.2, 3.2), z + rng.uniform(-3.2, 3.2)
        d = sc.dist_to_path(pts, gx, gz)
        if not (2.4 < d < 3.2):
            continue
        L = rng.uniform(1.0, 5.0)
        bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=rng.uniform(0.15, 0.35), radius2=0.0, depth=L,
                                        location=g2b(gx, -5.5 - L / 2, gz), rotation=(math.pi, 0, 0))
        bpy.context.active_object.data.materials.append(M["icicle"])
        ic += 1

    # Frozen lake; a huge moon high above and far up-screen, seen only in the ice.
    bpy.ops.mesh.primitive_plane_add(size=900, location=g2b(hx, LAKE_Y, hz))
    bpy.context.active_object.data.materials.append(M["lake"])
    mh = 150.0
    # Its mirror image sits at 2*LAKE_Y - h, which shows 1.19*(h - 2*LAKE_Y) further down-screen.
    mx, mz = rel(head, 14 + 1.19 * (mh - 2 * LAKE_Y), 30)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=22, location=g2b(mx, mh, mz), segments=64, ring_count=32)
    moon = bpy.context.active_object
    moon.data.materials.append(M["moon"])
    moon.visible_shadow = False
    # Faint stars in the sky above (seen in the lake).
    star_m = hq.pbr("pal_sky_star", "#ffffff", emit="#ffffff", emit_strength=12.0)
    for _ in range(400):
        sh = rng.uniform(120, 260)
        sx, sz = rel(head, rng.uniform(-60, 70) + 1.19 * (sh - 2 * LAKE_Y), rng.uniform(-110, 110))
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=rng.uniform(0.15, 0.4),
                                              location=g2b(sx, sh, sz))
        st = bpy.context.active_object
        st.data.materials.append(star_m)
        st.visible_shadow = False

    sc.motes(rng, 120, along=(head[0] - 30, head[0] + 40), lat=(head[1] - 20, head[1] + 20), height=(-10, 12),
             color="#efe8ff", strength=5.0)
    sc.sky_and_sun(sky="#3a2363", sky_strength=0.9, sun="#d9ccff", sun_energy=1.8, toward=(0.55, 0.85), elevation=34)
    sc.height_fog("#4b2f86", -14.0, LAKE_Y, max_f=0.55,
                  skip=("pal_road", "pal_line", "pal_mote", "pal_moon", "pal_sky_star", "pal_frozen_lake",
                        "pal_ledge_crystal"))
    sc.save_and_render("icecliff", target, LOOK, wide_scale=110.0)


main()
