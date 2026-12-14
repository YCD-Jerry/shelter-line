"""Chorus 1 "aurora" (bars 29-32), high quality, v2 "grand": a glacier ridge at night under the aurora.

The road runs along the snowy crest of a glacier ridge. Its flanks break into blue ice cliffs
that fall 60 m to a frozen lake, which mirrors the aurora. Forests of snow-laden spruce cover
the lower slopes; ice crystals glow along the road (they light up on the snare roll in the game);
huge aurora curtains hang beyond the ridge.

blender -b -P hq_aurora.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
SNOW_Y = -0.4
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.9, "bloom_threshold": 0.7, "bloom_tint": (0.85, 1.0, 0.95),
    "haze": "#24356e", "haze_from": 0.4, "haze_max": 0.3,
    "shadow_tint": (0.8, 0.85, 1.05), "vignette": 0.12, "saturation": 1.35,
    "shafts": (),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def snow_mat():
    m = hq.pbr("pal_snow", "#f2f6fb", rough=0.55, sheen=0.3)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.3
        bsdf.inputs["Subsurface Radius"].default_value = (0.6, 0.8, 1.0)
    # Sparkles: rare bright glints.
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 6.0
    rng = nt.nodes.new("ShaderNodeMapRange")
    rng.inputs["From Min"].default_value = 0.06
    rng.inputs["From Max"].default_value = 0.0
    nt.links.new(vor.outputs["Distance"], rng.inputs["Value"])
    pw = nt.nodes.new("ShaderNodeMath")
    pw.operation = "POWER"
    pw.inputs[1].default_value = 3.0
    nt.links.new(rng.outputs[0], pw.inputs[0])
    nt.links.new(pw.outputs[0], bsdf.inputs["Emission Strength"])
    bsdf.inputs["Emission Color"].default_value = (0.8, 0.95, 1.0, 1.0)
    return m


def aurora_mat(name, low, high, strength):
    """Emission curtain: colour from low to high along the ribbon height (UV v), vertical ray streaks,
    fading out at the bottom edge, top and ends."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    uv = nt.nodes.new("ShaderNodeUVMap")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs["UV"], sep.inputs[0])
    col = nt.nodes.new("ShaderNodeMix")
    col.data_type = "RGBA"
    col.inputs["A"].default_value = lp.hex_rgba(low)
    col.inputs["B"].default_value = lp.hex_rgba(high)
    nt.links.new(sep.outputs["Y"], col.inputs["Factor"])
    # Ray streaks along u.
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 12.0
    wave.inputs["Distortion"].default_value = 3.0
    wave.inputs["Detail"].default_value = 2.0
    nt.links.new(uv.outputs["UV"], wave.inputs["Vector"])
    streak = nt.nodes.new("ShaderNodeMapRange")
    streak.inputs["To Min"].default_value = 0.4
    nt.links.new(wave.outputs["Fac"], streak.inputs["Value"])
    # Fade: sharp-ish bottom edge, long soft top, soft ends.
    fb = nt.nodes.new("ShaderNodeMapRange")
    fb.inputs["From Max"].default_value = 0.08
    nt.links.new(sep.outputs["Y"], fb.inputs["Value"])
    ft = nt.nodes.new("ShaderNodeMapRange")
    ft.inputs["From Min"].default_value = 1.0
    ft.inputs["From Max"].default_value = 0.1
    nt.links.new(sep.outputs["Y"], ft.inputs["Value"])
    fe = nt.nodes.new("ShaderNodeMath")
    fe.operation = "PINGPONG"
    fe.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["X"], fe.inputs[0])
    fe2 = nt.nodes.new("ShaderNodeMapRange")
    fe2.inputs["From Max"].default_value = 0.15
    nt.links.new(fe.outputs[0], fe2.inputs["Value"])
    m1 = nt.nodes.new("ShaderNodeMath")
    m1.operation = "MULTIPLY"
    nt.links.new(fb.outputs[0], m1.inputs[0])
    nt.links.new(ft.outputs[0], m1.inputs[1])
    m2 = nt.nodes.new("ShaderNodeMath")
    m2.operation = "MULTIPLY"
    nt.links.new(m1.outputs[0], m2.inputs[0])
    nt.links.new(fe2.outputs[0], m2.inputs[1])
    m3 = nt.nodes.new("ShaderNodeMath")
    m3.operation = "MULTIPLY"
    nt.links.new(m2.outputs[0], m3.inputs[0])
    nt.links.new(streak.outputs[0], m3.inputs[1])
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Strength"].default_value = strength
    nt.links.new(col.outputs["Result"], em.inputs["Color"])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(m3.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def aurora_curtain(name, start_g, end_g, y0, height, mat, rng, waves=3, amp=4.0, n=120):
    """A folded ribbon hanging from y0 + height down to y0, following a wavy line on the ground plan."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    sx, sz = start_g
    ex, ez = end_g
    dx, dz = ex - sx, ez - sz
    L = math.hypot(dx, dz)
    nx, nz = -dz / L, dx / L
    ph = rng.uniform(0, 6.28)
    cols = []
    for i in range(n + 1):
        t = i / n
        off = amp * math.sin(t * waves * math.tau + ph) + amp * 0.4 * math.sin(t * waves * 2.7 * math.tau)
        gx, gz = sx + dx * t + nx * off, sz + dz * t + nz * off
        hh = height * (0.75 + 0.25 * math.sin(t * 5.1 + ph))
        cols.append((bm.verts.new(g2b(gx, y0, gz)), bm.verts.new(g2b(gx, y0 + hh, gz)), t))
    for (a0, a1, t0), (b0, b1, t1) in zip(cols, cols[1:]):
        f = bm.faces.new((a0, b0, b1, a1))
        for loop, uvv in zip(f.loops, ((t0, 0.0), (t1, 0.0), (t1, 1.0), (t0, 1.0))):
            loop[uvl].uv = uvv
    o = hq.mesh_obj(name, bm, [mat])
    o.visible_shadow = False
    return o


def pine(M, base_g, base_y, height, rng):
    """Snow-laden spruce: stacked drooping tiers, each with a snow cap."""
    gx, gz = base_g
    tiers = rng.randint(5, 7)
    hq.tube_curve("pine_trunk", [tuple(g2b(gx, base_y - 0.3, gz)), tuple(g2b(gx, base_y + height * 0.3, gz))],
                  height * 0.035, M["bark"])
    for i in range(tiers):
        t = i / tiers
        y = base_y + height * (0.12 + 0.82 * t)
        r = height * 0.32 * (1 - t) ** 0.9 + 0.3
        th = height * 0.26
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=r, radius2=0.05, depth=th)
        for v in bm.verts:
            if v.co.z < 0:
                v.co.z += rng.uniform(-0.12, 0.12) * r
                v.co.x *= rng.uniform(0.9, 1.1)
                v.co.y *= rng.uniform(0.9, 1.1)
        o = hq.mesh_obj("pine_tier", bm, [M["needles"]])
        o.location = g2b(gx, y, gz)
        hq.subsurf(o, 1)
        hq.smooth_shade(o)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=r * 0.82, radius2=0.04, depth=th * 0.55)
        for v in bm.verts:
            if v.co.z < 0:
                v.co.z += rng.uniform(-0.1, 0.1) * r
        c = hq.mesh_obj("pine_snow", bm, [M["snow"]])
        c.location = g2b(gx, y + th * 0.26, gz)
        hq.subsurf(c, 1)
        hq.smooth_shade(c)


def crystal_cluster(M, center_g, base_y, size, rng):
    """Ice crystals: a cluster of hexagonal prisms with pointed tips, leaning outward."""
    gx, gz = center_g
    for k in range(rng.randint(4, 8)):
        L = size * rng.uniform(0.5, 1.2)
        r = size * rng.uniform(0.1, 0.18)
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=r, radius2=r, depth=L)
        tip = bm.verts.new((0, 0, L / 2 + r * 1.6))
        top = [v for v in bm.verts if v.co.z > L / 2 - 1e-4 and v is not tip]
        for f in [f for f in bm.faces if all(v in top for v in f.verts)]:
            bm.faces.remove(f)
        top.sort(key=lambda v: math.atan2(v.co.y, v.co.x))
        for j in range(6):
            bm.faces.new((top[j], top[(j + 1) % 6], tip))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        o = hq.mesh_obj("crystal", bm, [M["ice"]])
        a = rng.uniform(0, math.tau)
        lean = rng.uniform(0.1, 0.6)
        o.location = g2b(gx, base_y + L * 0.35, gz)
        o.rotation_euler = (math.cos(a) * lean, math.sin(a) * lean, rng.uniform(0, 1))


def proto(builder):
    """Build objects with `builder()` at the origin and gather them into an unlinked collection."""
    before = set(bpy.data.objects)
    builder()
    new = [o for o in bpy.data.objects if o not in before]
    coll = bpy.data.collections.new("proto")
    for o in new:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        coll.objects.link(o)
    return coll


def instance(coll, loc, scale, rot):
    e = bpy.data.objects.new("inst", None)
    e.instance_type = "COLLECTION"
    e.instance_collection = coll
    e.location = loc
    e.scale = (scale, scale, scale)
    e.rotation_euler = (0, 0, rot)
    bpy.context.scene.collection.objects.link(e)
    return e


def glacier_mat():
    """Snow on gentle slopes, blue glacier ice on steep faces."""
    m = snow_mat()
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Normal"], sep.inputs[0])
    steep = nt.nodes.new("ShaderNodeMapRange")
    steep.inputs["From Min"].default_value = 0.55
    steep.inputs["From Max"].default_value = 0.42
    nt.links.new(sep.outputs["Z"], steep.inputs["Value"])
    nz = nt.nodes.new("ShaderNodeTexWave")
    nz.bands_direction = "Z"
    nz.inputs["Scale"].default_value = 0.05
    nz.inputs["Distortion"].default_value = 1.5
    nt.links.new(geo.outputs["Position"], nz.inputs["Vector"])
    ice = nt.nodes.new("ShaderNodeMix")
    ice.data_type = "RGBA"
    ice.inputs["A"].default_value = lp.hex_rgba("#5fb4e6")
    ice.inputs["B"].default_value = lp.hex_rgba("#a9e2f7")
    nt.links.new(nz.outputs["Fac"], ice.inputs["Factor"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = lp.hex_rgba("#f2f6fb")
    nt.links.new(steep.outputs[0], mix.inputs["Factor"])
    nt.links.new(ice.outputs["Result"], mix.inputs["B"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    rr = nt.nodes.new("ShaderNodeMapRange")
    rr.inputs["To Min"].default_value = 0.55
    rr.inputs["To Max"].default_value = 0.12
    nt.links.new(steep.outputs[0], rr.inputs["Value"])
    nt.links.new(rr.outputs[0], bsdf.inputs["Roughness"])
    # Glitter: tiny ice crystals that catch the light on the gentle snow.
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.inputs["Scale"].default_value = 1.4
    nt.links.new(geo.outputs["Position"], vor.inputs["Vector"])
    gl = nt.nodes.new("ShaderNodeMapRange")
    gl.inputs["From Min"].default_value = 0.075
    gl.inputs["From Max"].default_value = 0.035
    gl.inputs["To Max"].default_value = 5.0
    nt.links.new(vor.outputs["Distance"], gl.inputs["Value"])
    flatk = nt.nodes.new("ShaderNodeMath")
    flatk.operation = "SUBTRACT"
    flatk.inputs[0].default_value = 1.0
    nt.links.new(steep.outputs[0], flatk.inputs[1])
    glm = nt.nodes.new("ShaderNodeMath")
    glm.operation = "MULTIPLY"
    nt.links.new(gl.outputs[0], glm.inputs[0])
    nt.links.new(flatk.outputs[0], glm.inputs[1])
    bsdf.inputs["Emission Color"].default_value = lp.hex_rgba("#e9f6ff")
    nt.links.new(glm.outputs[0], bsdf.inputs["Emission Strength"])
    # Soft wind drifts in the snow surface.
    dr = nt.nodes.new("ShaderNodeTexWave")
    dr.inputs["Scale"].default_value = 0.12
    dr.inputs["Distortion"].default_value = 4.0
    nt.links.new(geo.outputs["Position"], dr.inputs["Vector"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = 0.45
    nt.links.new(dr.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def main():
    lp.reset_scene()
    hq.cycles(samples=160)
    bpy.context.scene.view_settings.exposure = float(os.environ.get("HQ_EXPOSURE", "-1.0"))
    rng = random.Random(29)
    M = {
        "snow": snow_mat(),
        "glacier": glacier_mat(),
        "needles": hq.pbr("pal_pine", "#2f5f63", rough=0.8, sheen=0.3),
        "bark": hq.pbr("pal_trunk_night", "#4a3c3c", rough=0.8),
        "ice": hq.pbr("pal_ice", "#a9e4f5", rough=0.05, transmission=0.9, ior=1.31, emit="#7fe8ff",
                      emit_strength=1.4),
        "lake": hq.pbr("pal_lake_ice", "#1c3466", rough=0.06, coat=1.0),
    }
    road_m = hq.pbr("pal_road", "#ffffff", rough=0.35, emit="#e8f4ff", emit_strength=0.5)
    line_m = hq.pbr("pal_line", "#ff86b0", rough=0.35, emit="#ff86b0", emit_strength=1.6)
    pts = sc.path_points()
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)
    samples = sc.road_samples(pts)

    # Glacier ridge: snowy shoulders, then ice cliffs down to the frozen lake.
    LAKE_Y = -60.0
    cx, cz = rel(head, 25, 0)
    g = sc.ground("glacier", M["glacier"], (cx, cz), 440, SNOW_Y, amp=0.0, res=300)
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    heights = {}
    for v in g.data.vertices:
        gx, gz = v.co.x, -v.co.y
        d = sc.dist_to_path(pts, gx, gz)
        drop = min(70.0, 0.1 * max(0.0, d - 2.6) ** 1.9 + 0.01 * max(0.0, d - 11.0) ** 3.0)
        roll = (2.5 * math.sin(gx * 0.07 + ph[0]) * math.cos(gz * 0.06 + ph[1])
                + 1.2 * math.sin(gx * 0.2 + gz * 0.15 + ph[2])) * min(1.0, max(0.0, (d - 4) / 10))
        y = SNOW_Y - drop + roll
        # Terraces lower down, where the forests grow.
        if y < -30:
            y = max(y, -38 - 3 * math.sin(gx * 0.05 + gz * 0.04))
        v.co.z = max(y, LAKE_Y - 4)
    g.data.update()
    for p in g.data.polygons:
        p.use_smooth = True
    bpy.ops.mesh.primitive_plane_add(size=700, location=g2b(hx, LAKE_Y, hz))
    bpy.context.active_object.data.materials.append(M["lake"])

    # Spruce prototypes, instanced in forests on the shoulders and terraces.
    protos = [proto(lambda h=h: pine(M, (0.0, 0.0), 0.0, h, rng)) for h in (7.0, 9.0, 11.0)]
    bvh_pts = [(v.co.x, -v.co.y, v.co.z) for v in g.data.vertices]
    n_trees = 0
    for _ in range(9000):
        if n_trees >= 520:
            break
        gx, gz, y = rng.choice(bvh_pts)
        al, la = to_along_lat(gx, gz)
        if abs(al - head[0] - 20) > 75 or abs(la - head[1]) > 70:
            continue
        d = sc.dist_to_path(pts, gx, gz)
        if d < 4.5 or y < LAKE_Y + 1:
            continue
        # Trees cling to gentle ground: the shoulders and the forest terraces.
        if not (-34 > y > -42 or (d < 13 and y > -6)):
            continue
        s = rng.uniform(0.6, 1.25)
        if y > -6 and sc.hides_road(samples, gx, gz, y + 11 * s, 3.5 * s):
            continue
        instance(rng.choice(protos), g2b(gx, y - 0.3, gz), s, rng.uniform(0, math.tau))
        n_trees += 1
    print("TREES", n_trees)

    # Ice crystal clusters along the road.
    for s_ in range(4, 60, 5):
        x, z = sc.point_at(pts, s_ + rng.uniform(-1, 1))
        a, l = to_along_lat(x, z)
        side = 1 if (s_ // 5) % 2 else -1
        gx, gz = at(a + rng.uniform(-1, 1), l + side * rng.uniform(2.6, 3.6))
        if sc.dist_to_path(pts, gx, gz) < 2.2:
            continue
        crystal_cluster(M, (gx, gz), SNOW_Y, rng.uniform(1.0, 1.8), rng)

    # Huge aurora curtains beyond the ridge (up-screen: they never cover the road).
    green = aurora_mat("pal_aurora_green", "#5ff0b0", "#a070f0", 5.0)
    violet = aurora_mat("pal_aurora_violet", "#7ff5c8", "#c070f0", 4.0)
    for k, (da0, da1, dl0, dl1, y0, hh, m) in enumerate((
            (38, 70, -70, 10, -20, 95, green),
            (52, 95, -20, 70, -15, 110, violet),
            (26, 50, 30, 75, -25, 80, green))):
        aurora_curtain(f"aurora{k}", rel(head, da0, dl0), rel(head, da1, dl1), y0, hh, m, rng, waves=4 + k, amp=7.0)
        aurora_curtain(f"aurora{k}b", rel(head, da0 + 4, dl0 + 3), rel(head, da1 + 4, dl1 + 3), y0 + 6, hh * 0.8, m,
                       rng, waves=3 + k, amp=8.0)
    for (da, dl, col, power) in ((20, -20, "#6ff2c2", 2500), (30, 25, "#b48cf5", 2000)):
        ld = bpy.data.lights.new("aurora_light", "AREA")
        ld.shape = "DISK"
        ld.size = 60
        ld.energy = power
        ld.color = lp.hex_rgba(col)[:3]
        lo = hq.link(bpy.data.objects.new("aurora_light", ld))
        gx, gz = rel(head, da, dl)
        lo.location = g2b(gx, 35, gz)

    sc.motes(rng, 120, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 16, head[1] + 16), height=(0.5, 16),
             color="#e6f4ff", strength=5.0)
    sc.sky_and_sun(sky="#14215a", sky_strength=1.2, sun="#8fa8ff", sun_energy=1.6, sun_angle=1.0,
                   toward=(0.3, -0.95), elevation=35)
    sc.height_fog("#1a2c66", -12.0, LAKE_Y, max_f=0.45,
                  skip=("pal_road", "pal_line", "pal_mote", "pal_beam", "pal_aurora", "pal_ice", "pal_lake"))
    sc.save_and_render("aurora", target, LOOK, wide_scale=110.0)


main()
