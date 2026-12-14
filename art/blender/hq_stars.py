"""Outro "launch" last part, high quality, "grand": the sea of stars.

The road, now a faint glowing path, floats in space. Far below it a whole spiral galaxy glows;
thousands of stars hang at every depth, and a tiny capsule
floats beside the road with its window lit.

blender -b -P hq_stars.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
GALAXY_Y = -90.0
H = math.sqrt(0.5)

LOOK = {
    "bloom": 1.0, "bloom_threshold": 0.6, "bloom_tint": (0.9, 0.92, 1.0),
    "haze": "#1a2a5c", "haze_from": 0.3, "haze_max": 0.15,
    "shadow_tint": (0.85, 0.9, 1.05), "vignette": 0.18, "saturation": 1.25, "shafts": (),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def galaxy_mat():
    """Spiral arms in polar coordinates (angle - k*log r), dust noise, bright core."""
    m = bpy.data.materials.new("pal_galaxy")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    ang = nt.nodes.new("ShaderNodeMath")
    ang.operation = "ARCTAN2"
    nt.links.new(sep.outputs["Y"], ang.inputs[0])
    nt.links.new(sep.outputs["X"], ang.inputs[1])
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(tc.outputs["Object"], ln.inputs[0])
    lg = nt.nodes.new("ShaderNodeMath")
    lg.operation = "LOGARITHM"
    lg.inputs[1].default_value = 2.718
    add = nt.nodes.new("ShaderNodeMath")
    add.operation = "ADD"
    nt.links.new(ln.outputs["Value"], add.inputs[0])
    add.inputs[1].default_value = 0.05
    nt.links.new(add.outputs[0], lg.inputs[0])
    k = nt.nodes.new("ShaderNodeMath")
    k.operation = "MULTIPLY"
    k.inputs[1].default_value = 4.0
    nt.links.new(lg.outputs[0], k.inputs[0])
    a2 = nt.nodes.new("ShaderNodeMath")
    a2.operation = "MULTIPLY"
    a2.inputs[1].default_value = 2.0
    nt.links.new(ang.outputs[0], a2.inputs[0])
    ph = nt.nodes.new("ShaderNodeMath")
    ph.operation = "SUBTRACT"
    nt.links.new(a2.outputs[0], ph.inputs[0])
    nt.links.new(k.outputs[0], ph.inputs[1])
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = 3.0
    nz.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    wob = nt.nodes.new("ShaderNodeMath")
    wob.operation = "MULTIPLY_ADD"
    wob.inputs[1].default_value = 2.5
    nt.links.new(nz.outputs["Fac"], wob.inputs[0])
    nt.links.new(ph.outputs[0], wob.inputs[2])
    sn = nt.nodes.new("ShaderNodeMath")
    sn.operation = "SINE"
    nt.links.new(wob.outputs[0], sn.inputs[0])
    arm = nt.nodes.new("ShaderNodeMapRange")
    arm.inputs["From Min"].default_value = 0.2
    arm.inputs["From Max"].default_value = 1.0
    nt.links.new(sn.outputs[0], arm.inputs["Value"])
    fall = nt.nodes.new("ShaderNodeMapRange")
    fall.inputs["From Min"].default_value = 1.0
    fall.inputs["From Max"].default_value = 0.0
    nt.links.new(ln.outputs["Value"], fall.inputs["Value"])
    core = nt.nodes.new("ShaderNodeMath")
    core.operation = "POWER"
    core.inputs[1].default_value = 6.0
    nt.links.new(fall.outputs[0], core.inputs[0])
    armf = nt.nodes.new("ShaderNodeMath")
    armf.operation = "MULTIPLY"
    nt.links.new(arm.outputs[0], armf.inputs[0])
    nt.links.new(fall.outputs[0], armf.inputs[1])
    tot = nt.nodes.new("ShaderNodeMath")
    tot.operation = "MULTIPLY_ADD"
    tot.inputs[1].default_value = 1.1
    nt.links.new(core.outputs[0], tot.inputs[0])
    nt.links.new(armf.outputs[0], tot.inputs[2])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    cols = [(0.0, "#05081a"), (0.25, "#2a3a8a"), (0.55, "#8a7ad8"), (0.8, "#ffd2e8"), (1.0, "#fff6e0")]
    while len(els) < len(cols):
        els.new(0.5)
    for e, (p, c) in zip(els, cols):
        e.position = p
        e.color = lp.hex_rgba(c)
    clamp = nt.nodes.new("ShaderNodeClamp")
    nt.links.new(tot.outputs[0], clamp.inputs["Value"])
    nt.links.new(clamp.outputs[0], ramp.inputs["Fac"])
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    st = nt.nodes.new("ShaderNodeMath")
    st.operation = "MULTIPLY_ADD"
    st.inputs[1].default_value = 2.4
    st.inputs[2].default_value = 0.08
    nt.links.new(tot.outputs[0], st.inputs[0])
    nt.links.new(st.outputs[0], em.inputs["Strength"])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(clamp.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    add2 = nt.nodes.new("ShaderNodeAddShader")
    nt.links.new(mix.outputs[0], add2.inputs[0])
    nt.links.new(em.outputs[0], add2.inputs[1])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def star_field(name, rng, n, box_c, size, y_range, colors):
    """Stars as instanced tiny spheres on the vertices of a point mesh."""
    bm = bmesh.new()
    for _ in range(n):
        gx = box_c[0] + rng.uniform(-size, size)
        gz = box_c[1] + rng.uniform(-size, size)
        bm.verts.new(g2b(gx, rng.uniform(*y_range), gz))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    holder = hq.link(bpy.data.objects.new(name, me))
    holder.instance_type = "VERTS"
    for i, (col, r, st) in enumerate(colors):
        mat = hq.pbr(f"pal_star_{name}_{i}", "#ffffff", emit=col, emit_strength=st)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=(0, 0, 0))
        s = bpy.context.active_object
        s.data.materials.append(mat)
        s.parent = holder
        s.location = (rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6), rng.uniform(-0.6, 0.6)) if i else (0, 0, 0)
        s.visible_shadow = False
    return holder


def radial_glow_mat():
    """Soft disc glow: warm at the centre, violet-blue toward the rim, fading to nothing."""
    m = bpy.data.materials.new("pal_galaxy_glow")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    ln = nt.nodes.new("ShaderNodeVectorMath")
    ln.operation = "LENGTH"
    nt.links.new(tc.outputs["Object"], ln.inputs[0])
    fall = nt.nodes.new("ShaderNodeMapRange")
    fall.inputs["From Min"].default_value = 0.0
    fall.inputs["From Max"].default_value = 1.0
    fall.inputs["To Min"].default_value = 1.0
    fall.inputs["To Max"].default_value = 0.0
    nt.links.new(ln.outputs["Value"], fall.inputs["Value"])
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 3.0
    nt.links.new(fall.outputs[0], pw.inputs[0])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = lp.hex_rgba("#2a2f7a")
    ramp.color_ramp.elements[1].color = lp.hex_rgba("#ffd2a0")
    ramp.color_ramp.elements.new(0.35).color = lp.hex_rgba("#7a6cff")
    nt.links.new(pw.outputs[0], ramp.inputs["Fac"])
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(ramp.outputs["Color"], em.inputs["Color"])
    st = nt.nodes.new("ShaderNodeMath")
    st.operation = "MULTIPLY"
    st.inputs[1].default_value = 0.9
    nt.links.new(pw.outputs[0], st.inputs[0])
    nt.links.new(st.outputs[0], em.inputs["Strength"])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(pw.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    bpy.context.scene.cycles.volume_bounces = 0
    bpy.context.scene.cycles.volume_step_rate = 4.0
    rng = random.Random(122)
    road_m = hq.pbr("pal_road", "#e8f0ff", rough=0.3, emit="#cfe0ff", emit_strength=0.9)
    line_m = hq.pbr("pal_line", "#ff86b0", rough=0.35, emit="#ff86b0", emit_strength=1.4)
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # The galaxy far below: a faint radial glow plus ~120k real points of light in spiral arms.
    gx, gz = rel(head, 100, 36)
    bpy.ops.mesh.primitive_circle_add(vertices=128, radius=1.0, fill_type="NGON", location=g2b(gx, GALAXY_Y - 2, gz))
    gal = bpy.context.active_object
    gal.scale = (54, 54, 1)
    gal.data.materials.append(radial_glow_mat())
    gal.visible_shadow = False

    def star_card(name, color, strength):
        m = hq.pbr("pal_gstar_" + name, "#ffffff", emit=color, emit_strength=strength)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1.0, location=(0, 0, -5000))
        c = bpy.context.active_object
        c.name = "gstar_" + name
        c.data.materials.append(m)
        c.hide_render = True
        c.visible_shadow = False
        return c

    def disk_pt(r, th, thick):
        x, z = gx + math.cos(th) * r, gz + math.sin(th) * r
        return g2b(x, GALAXY_Y + rng.gauss(0, thick), z)

    core, arms, knots = [], [], []
    for _ in range(14000):
        r = abs(rng.gauss(0, 5.0))
        core.append(disk_pt(r, rng.uniform(0, math.tau), 2.5 * math.exp(-r / 10)))
    for _ in range(80000):
        u = rng.random()
        r = 4.0 + 46.0 * u ** 0.8
        if rng.random() < 0.92:
            arm = rng.randrange(2)
            th = arm * math.pi + 2.6 * math.log(r / 4.0) + rng.gauss(0, 0.07 + 0.1 * u)
        else:
            th = rng.uniform(0, math.tau)
        arms.append(disk_pt(r, th, 0.8))
    for _ in range(140):
        u = rng.random()
        r = 8.0 + 40.0 * u
        arm = rng.randrange(2)
        th = arm * math.pi + 2.6 * math.log(r / 4.0) + rng.gauss(0, 0.08)
        c = disk_pt(r, th, 0.5)
        for _k in range(rng.randint(10, 30)):
            knots.append(c + Vector((rng.gauss(0, 1.0), rng.gauss(0, 1.0), rng.gauss(0, 0.4))))
    sc.gn_instance("galaxy_core", core, star_card("core", "#ffd6a0", 2.2), scale=(0.05, 0.14), random_rot=False)
    sc.gn_instance("galaxy_arms", arms, star_card("arm", "#b9ccff", 1.9), scale=(0.03, 0.08), random_rot=False, seed=3)
    sc.gn_instance("galaxy_knots", knots, star_card("knot", "#ff92c8", 3.0), scale=(0.05, 0.14), random_rot=False,
                   seed=5)
    print("GALAXY", len(core), len(arms), len(knots))

    # Stars at every depth, in varied colours and sizes.
    field = []
    for name, n, yr, col, size, st in (("far", 7000, (-85, -30), "#ffffff", (0.03, 0.08), 8.0),
                                         ("blue", 3000, (-60, -10), "#bcd2ff", (0.03, 0.07), 8.0),
                                         ("warm", 2000, (-40, -4), "#ffdcb0", (0.03, 0.07), 7.0),
                                         ("bright", 120, (-70, -6), "#eef4ff", (0.1, 0.2), 12.0),
                                         ("near", 260, (-4, 14), "#ffffff", (0.03, 0.06), 8.0)):
        p_ = [g2b(hx + rng.uniform(-130, 130), rng.uniform(*yr), hz + rng.uniform(-130, 130)) for _ in range(n)]
        sc.gn_instance("stars_" + name, p_, star_card(name, col, st), scale=size, random_rot=False, seed=len(field) + 9)
        field.append(name)

    # The tiny capsule beside the road.
    cx, cz = rel(head, 3.0, 5.5)
    body = hq.pbr("pal_capsule", "#f4f6fa", rough=0.25, coat=1.0)
    win = hq.pbr("pal_capsule_window", "#ffe8c0", emit="#ffd9a0", emit_strength=6.0)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1.0, location=g2b(cx, 1.6, cz))
    cap = bpy.context.active_object
    cap.scale = (1.0, 1.0, 1.35)
    cap.rotation_euler = (math.radians(20), math.radians(-25), 0)
    cap.data.materials.append(body)
    hq.smooth_shade(cap)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.45,
                                         location=g2b(cx, 1.6, cz) + Vector((-0.55, -0.55, 0.3)))
    w = bpy.context.active_object
    w.scale = (1, 1, 0.8)
    w.data.materials.append(win)
    hq.smooth_shade(w)
    ld = bpy.data.lights.new("capsule_glow", "POINT")
    ld.energy = 300
    ld.color = lp.hex_rgba("#ffd9a0")[:3]
    hq.link(bpy.data.objects.new("capsule_glow", ld)).location = g2b(cx, 1.6, cz) + Vector((-1.2, -1.2, 0.4))

    sc.sky_and_sun(sky="#050a1c", sky_strength=1.0, sun="#cfe0ff", sun_energy=1.2, sun_angle=1.0,
                   toward=(0.3, 1.0), elevation=40)
    sc.save_and_render("stars", target, LOOK, wide_scale=110.0)


main()
