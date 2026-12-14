"""Building blocks shared by the per-section high-quality scenes (Cycles).

Road and line, sky light and sun, light pillars, cumulus clouds, floating light motes,
stone-like materials, rolling ground. Game coords: Y up, A = +X, B = +Z.
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Vector

import hq_lib as hq
import lowpoly as lp
from hq_lib import at, g2b

SEGMENTS = [5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 5.4, 3.6, 3.6, 1.8, 5.4, 5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 3.6,
            5.4, 3.6, 3.6, 5.4, 1.8, 3.6, 5.4, 3.6, 3.6, 3.6, 5.4, 3.6]


def path_points(segments=SEGMENTS):
    pts = [(0.0, 0.0)]
    for i, L in enumerate(segments):
        x, z = pts[-1]
        pts.append((x + L, z) if i % 2 == 0 else (x, z + L))
    return pts


def point_at(pts, s):
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if s <= L:
            t = s / L
            return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
        s -= L
    return pts[-1]


def dist_to_path(pts, x, z):
    best = 1e9
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        best = min(best, math.hypot(max(x0 - x, 0, x - x1), max(z0 - z, 0, z - z1)))
    return best


def union_slab(name, rects, y0, y1, mat, bev):
    """Union of boxes (exact boolean), dissolve, bevel: no overlapping faces at corners."""
    coll = bpy.data.collections.new(name + "_parts")
    bpy.context.scene.collection.children.link(coll)
    objs = []
    for k, (x0, x1, z0, z1) in enumerate(rects):
        bm = bmesh.new()
        res = bmesh.ops.create_cube(bm, size=1.0)
        for v in res["verts"]:
            v.co = g2b(x0 if v.co.x < 0 else x1, y0 if v.co.z < 0 else y1, z0 if v.co.y < 0 else z1)
        me = bpy.data.meshes.new(f"{name}{k}")
        bm.to_mesh(me)
        bm.free()
        o = bpy.data.objects.new(f"{name}{k}", me)
        coll.objects.link(o)
        objs.append(o)
    base = objs[0]
    coll.objects.unlink(base)
    bpy.context.scene.collection.objects.link(base)
    if len(objs) > 1:
        bo = base.modifiers.new("union", "BOOLEAN")
        bo.operation = "UNION"
        bo.operand_type = "COLLECTION"
        bo.collection = coll
        bo.solver = "EXACT"
        bpy.context.view_layer.objects.active = base
        bpy.ops.object.modifier_apply(modifier="union")
    for o in objs[1:]:
        bpy.data.objects.remove(o)
    bpy.data.collections.remove(coll)
    bm = bmesh.new()
    bm.from_mesh(base.data)
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(1), verts=bm.verts, edges=bm.edges)
    bm.to_mesh(base.data)
    bm.free()
    base.name = name
    base.data.materials.clear()
    base.data.materials.append(mat)
    hq.bevel(base, bev, 3)
    return base


def road_and_line(head_at, road_mat, line_mat, road_until=None, pts=None):
    pts = pts or path_points()
    road = []
    walked = 0.0
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if road_until is not None and walked >= road_until:
            break
        e = b if road_until is None or walked + L <= road_until else point_at(pts, road_until)
        x0, x1 = sorted((a[0], e[0]))
        z0, z1 = sorted((a[1], e[1]))
        road.append((x0 - 1.0, x1 + 1.0, z0 - 1.0, z1 + 1.0))
        walked += L
    union_slab("road", road, -0.35, 0.0, road_mat, 0.06)
    line, walked = [], 0.0
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if walked >= head_at:
            break
        e = b if walked + L <= head_at else point_at(pts, head_at)
        x0, x1 = sorted((a[0], e[0]))
        z0, z1 = sorted((a[1], e[1]))
        line.append((x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5))
        walked += L
    union_slab("line", line, 0.0, 1.0, line_mat, 0.07)
    hx, hz = point_at(pts, head_at)
    return g2b(hx, 0.5, hz), pts


def road_mats():
    return (hq.pbr("pal_road", "#ffffff", rough=0.35, emit="#ffffff", emit_strength=0.18),
            hq.pbr("pal_line", "#ff86b0", rough=0.35, emit="#ff86b0", emit_strength=0.3))


def sky_and_sun(sky="#cfe9fb", sky_strength=1.2, sun="#fff0e2", sun_energy=3.8, sun_angle=4.0,
                toward=(0.55, 0.85), elevation=34.0):
    scene = bpy.context.scene
    world = bpy.data.worlds.new("sky")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lp.hex_rgba(sky)
    bg.inputs["Strength"].default_value = sky_strength
    sd = bpy.data.lights.new("sun", "SUN")
    sd.energy = sun_energy
    sd.color = lp.hex_rgba(sun)[:3]
    sd.angle = math.radians(sun_angle)
    o = hq.link(bpy.data.objects.new("sun", sd))
    ax, az = at(*toward)
    d = g2b(ax, 0.0, az).normalized()
    e = math.radians(elevation)
    o.rotation_euler = Vector((d.x * math.cos(e), d.y * math.cos(e), -math.sin(e))).to_track_quat("-Z", "Y").to_euler()


def motes(rng, n, along=(-30, 60), lat=(-30, 30), height=(2, 30), base_y=0.0, color="#fff6ea", strength=9.0):
    mat = hq.pbr("pal_mote", "#ffffff", emit=color, emit_strength=strength)
    bm = bmesh.new()
    for _ in range(n):
        gx, gz = at(rng.uniform(*along), rng.uniform(*lat))
        c = g2b(gx, base_y + rng.uniform(*height), gz)
        res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rng.uniform(0.06, 0.16))
        for v in res["verts"]:
            v.co += c
    o = hq.mesh_obj("motes", bm, [mat], smooth=True)
    o.visible_shadow = False
    return o


def light_pillar(gx, gz, y0, height=400.0, radius=2.2, color="#ffffff", strength=6.0):
    """A soft beam of light falling from the sky: emissive core plus a fading glow shell."""
    m = bpy.data.materials.new("pal_beam")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lp.hex_rgba(color)
    em.inputs["Strength"].default_value = strength
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.35
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value = 0.0
    ramp.inputs["From Max"].default_value = 0.9
    ramp.inputs["To Min"].default_value = 0.15
    ramp.inputs["To Max"].default_value = 1.0
    nt.links.new(lw.outputs["Facing"], ramp.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(ramp.outputs[0], mix.inputs[0])
    nt.links.new(em.outputs[0], mix.inputs[1])
    nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    objs = []
    for r, k in ((radius, 1.0), (radius * 2.6, 0.25)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=height, end_fill_type="NOTHING",
                                            location=g2b(gx, y0 + height / 2, gz))
        c = bpy.context.active_object
        mm = m if k == 1.0 else m.copy()
        if k != 1.0:
            next(n for n in mm.node_tree.nodes if n.type == "EMISSION").inputs["Strength"].default_value = strength * k
        c.data.materials.append(mm)
        c.visible_shadow = False
        hq.smooth_shade(c)
        objs.append(c)
    # A glowing pool where it lands.
    bpy.ops.mesh.primitive_circle_add(vertices=48, radius=radius * 4, fill_type="TRIFAN",
                                      location=g2b(gx, y0 + 0.05, gz))
    pool = bpy.context.active_object
    pm = hq.pbr("pal_beam_pool", "#ffffff", emit=color, emit_strength=strength * 0.35, alpha=0.6)
    pool.data.materials.append(pm)
    pool.visible_shadow = False
    objs.append(pool)
    return objs


def cumulus(rng, center, size, mat, n=14):
    """A puffy cumulus cloud made of merged spheres (metaballs)."""
    mb = bpy.data.metaballs.new("cloud")
    mb.resolution = size * 0.06
    mb.render_resolution = size * 0.05
    for _ in range(n):
        e = mb.elements.new()
        e.co = (rng.uniform(-1, 1) * size * 0.9, rng.uniform(-1, 1) * size * 0.5, abs(rng.gauss(0, 0.35)) * size * 0.6)
        e.radius = size * rng.uniform(0.35, 0.6)
    o = hq.link(bpy.data.objects.new("cloud", mb))
    o.location = center
    mb.materials.append(mat)
    return o


def stone_mat(name, a, b, rough=0.7, scale=0.35, bump=0.25):
    """Stone with soft mottled colour and a light bump, no image textures."""
    m = hq.pbr(name, a, rough=rough)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tex = nt.nodes.new("ShaderNodeTexNoise")
    tex.inputs["Scale"].default_value = scale
    tex.inputs["Detail"].default_value = 6.0
    ramp = nt.nodes.new("ShaderNodeMix")
    ramp.data_type = "RGBA"
    ramp.inputs["A"].default_value = lp.hex_rgba(a)
    ramp.inputs["B"].default_value = lp.hex_rgba(b)
    nt.links.new(tex.outputs["Fac"], ramp.inputs["Factor"])
    nt.links.new(ramp.outputs["Result"], bsdf.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    tex2 = nt.nodes.new("ShaderNodeTexNoise")
    tex2.inputs["Scale"].default_value = scale * 6
    nt.links.new(tex2.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def ground(name, mat, center, size, y, amp=0.0, freq=0.05, res=120, seed=0, flat_near=None):
    """Large ground sheet with gentle rolling noise; flattened near the road if flat_near=(pts, r)."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=res, y_segments=res, size=size / 2)
    rnd = random.Random(seed)
    ph = [rnd.uniform(0, 6.28) for _ in range(4)]
    cx, cz = center
    for v in bm.verts:
        gx, gz = cx + v.co.x, cz - v.co.y
        hgt = amp * (math.sin(gx * freq + ph[0]) * math.cos(gz * freq * 0.8 + ph[1])
                     + 0.5 * math.sin(gx * freq * 2.3 + gz * freq * 1.7 + ph[2]))
        if flat_near:
            d = dist_to_path(flat_near[0], gx, gz)
            hgt *= min(1.0, max(0.0, (d - flat_near[1]) / 6.0))
        v.co = g2b(gx, y + hgt, gz)
    o = hq.mesh_obj(name, bm, [mat], smooth=True)
    return o


def height_fog(color, y_clear, y_full, max_f=0.85, skip=("pal_road", "pal_line", "pal_mote", "pal_beam")):
    """Aerial haze by height: things far below the road fade into the sky colour.
    Inserted into every material (except the road, line and glowing bits) as an emission mix."""
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.startswith(skip):
            continue
        nt = m.node_tree
        out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        if out is None or not out.inputs["Surface"].links:
            continue
        src = out.inputs["Surface"].links[0].from_socket
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        rng = nt.nodes.new("ShaderNodeMapRange")
        rng.inputs["From Min"].default_value = y_clear
        rng.inputs["From Max"].default_value = y_full
        rng.inputs["To Min"].default_value = 0.0
        rng.inputs["To Max"].default_value = max_f
        rng.clamp = True
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = lp.hex_rgba(color)
        em.inputs["Strength"].default_value = 1.0
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(geo.outputs["Position"], sep.inputs[0])
        nt.links.new(sep.outputs["Z"], rng.inputs["Value"])
        nt.links.new(rng.outputs[0], mix.inputs[0])
        nt.links.new(src, mix.inputs[1])
        nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])


def rock(name, center, size, mat, rng, squash=(1.0, 1.0, 1.0), detail=3, strength=0.35, flat_top=False, noise=None):
    """Natural rock: icosphere with cloud-noise displacement, smooth shaded."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=1.0)
    for v in bm.verts:
        z = v.co.z
        if flat_top and z > 0.25:
            z = 0.25 + (z - 0.25) * 0.15
        v.co = Vector((v.co.x * size * squash[0], v.co.y * size * squash[1], z * size * squash[2]))
    o = hq.mesh_obj(name, bm, [mat], smooth=True)
    tex = bpy.data.textures.new(name + "_n", "CLOUDS")
    tex.noise_scale = (noise or rng.uniform(0.5, 0.9)) * size
    tex.noise_depth = 2
    d = o.modifiers.new("displace", "DISPLACE")
    d.texture = tex
    d.texture_coords = "OBJECT"
    d.strength = strength * size
    d.mid_level = 0.5
    o.location = center
    o.rotation_euler = (rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, 6.28))
    return o


def depth_fog(color, d_clear, d_full, max_f=0.7, skip=("pal_road", "pal_line", "pal_mote", "pal_beam")):
    """Aerial haze by distance from the camera: far things fade toward the sky colour."""
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.startswith(skip):
            continue
        nt = m.node_tree
        out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        if out is None or not out.inputs["Surface"].links:
            continue
        src = out.inputs["Surface"].links[0].from_socket
        cam = nt.nodes.new("ShaderNodeCameraData")
        rng = nt.nodes.new("ShaderNodeMapRange")
        rng.inputs["From Min"].default_value = d_clear
        rng.inputs["From Max"].default_value = d_full
        rng.inputs["To Max"].default_value = max_f
        rng.clamp = True
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs["Color"].default_value = lp.hex_rgba(color)
        mix = nt.nodes.new("ShaderNodeMixShader")
        nt.links.new(cam.outputs["View Z Depth"], rng.inputs["Value"])
        nt.links.new(rng.outputs[0], mix.inputs[0])
        nt.links.new(src, mix.inputs[1])
        nt.links.new(em.outputs[0], mix.inputs[2])
        nt.links.new(mix.outputs[0], out.inputs["Surface"])


def strata_mat(name, colors, scale=0.22, distortion=3.0, bump=0.35):
    """Layered sandstone: horizontal bands (wave texture along Z) through a colour ramp, rocky bump."""
    m = hq.pbr(name, colors[0], rough=0.85)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "Z"
    wave.inputs["Scale"].default_value = scale
    wave.inputs["Distortion"].default_value = distortion
    wave.inputs["Detail"].default_value = 2.0
    wave.inputs["Detail Scale"].default_value = 0.6
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    els = ramp.color_ramp.elements
    n = len(colors)
    while len(els) < n:
        els.new(0.5)
    for i, c in enumerate(colors):
        els[i].position = i / (n - 1)
        els[i].color = lp.hex_rgba(c)
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bsdf.inputs["Base Color"])
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 2.5
    noise.inputs["Detail"].default_value = 8.0
    bp = nt.nodes.new("ShaderNodeBump")
    bp.inputs["Strength"].default_value = bump
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bp.inputs["Height"])
    nt.links.new(bp.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def mesa(name, center_g, base_y, radius, height, mat, rng, layers=5, n=56, top_mat=None, bevel=0.15):
    """Flat-topped butte: stacked strata that step inward at ledges, a rubble skirt at the foot,
    and vertical grooves in the cliffs. center_g = game (x, z)."""
    bm = bmesh.new()
    ph = [rng.uniform(0, 6.28) for _ in range(6)]

    def r_at(th, k):
        return radius * k * (1 + 0.16 * math.sin(2 * th + ph[0]) + 0.1 * math.sin(3 * th + ph[1])
                             + 0.05 * math.sin(7 * th + ph[2]) + 0.025 * math.sin(19 * th + ph[3]))

    rings = []
    # Rubble skirt: wide at the ground, sloping up to the first cliff.
    hs = [(0.0, 1.32), (height * 0.12, 1.08)]
    y = height * 0.12
    lh = (height - y) / layers
    k = 1.0
    for i in range(layers):
        hs.append((y, k))
        y += lh
        hs.append((y - lh * 0.04, k * 0.985))
        k *= rng.uniform(0.88, 0.95)
        hs.append((y, k))
    for hy, kk in hs:
        ring = []
        for j in range(n):
            th = j / n * math.tau
            r = r_at(th, kk)
            ring.append(bm.verts.new(g2b(center_g[0] + math.cos(th) * r, base_y + hy, center_g[1] + math.sin(th) * r)))
        rings.append(ring)
    for ra, rb in zip(rings, rings[1:]):
        for j in range(n):
            bm.faces.new((ra[j], ra[(j + 1) % n], rb[(j + 1) % n], rb[j]))
    top = bm.faces.new(rings[-1])
    bottom = bm.faces.new(list(reversed(rings[0])))
    bmesh.ops.triangulate(bm, faces=[top, bottom])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = hq.mesh_obj(name, bm, [mat] + ([top_mat] if top_mat else []))
    if top_mat:
        for p in o.data.polygons:
            if p.normal.z > 0.9 and p.center.z > base_y + height * 0.98:
                p.material_index = 1
    if bevel:
        hq.bevel(o, bevel, 2)
    return o


def leaf_mat(name, a, b):
    """Foliage: two greens mixed per clump (Object Info random), soft sheen, a little translucency."""
    m = hq.pbr(name, a, rough=0.6, sheen=0.15)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    oi = nt.nodes.new("ShaderNodeObjectInfo")
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = lp.hex_rgba(a)
    mix.inputs["B"].default_value = lp.hex_rgba(b)
    nt.links.new(oi.outputs["Random"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.15
    return m


def big_tree(name, base_g, base_y, height, bark, leaf, rng, spread=1.0, clumps=110):
    """Broad tree: tapered trunk and branches (curves), crown of displaced leaf clumps."""
    objs = []
    gx, gz = base_g
    trunk_top = base_y + height * 0.48
    pts = [g2b(gx, base_y - 0.5, gz), g2b(gx + 0.2, base_y + height * 0.2, gz - 0.1), g2b(gx - 0.1, trunk_top, gz + 0.15)]
    t = hq.tube_curve(name + "_trunk", [tuple(p) for p in pts], height * 0.042, bark)
    for p, r in zip(t.data.splines[0].points, (1.6, 1.0, 0.75)):
        p.radius = r
    objs.append(t)
    # Flared roots.
    for i in range(5):
        a = i / 5 * math.tau + rng.uniform(-0.3, 0.3)
        r0 = height * 0.05
        root = hq.tube_curve(name + "_root", [tuple(g2b(gx, base_y + height * 0.09, gz)),
                                              tuple(g2b(gx + math.cos(a) * r0 * 1.4, base_y + height * 0.02, gz + math.sin(a) * r0 * 1.4)),
                                              tuple(g2b(gx + math.cos(a) * r0 * 2.6, base_y - 0.2, gz + math.sin(a) * r0 * 2.6))],
                             height * 0.022, bark)
        for p, r in zip(root.data.splines[0].points, (1.0, 0.7, 0.3)):
            p.radius = r
        objs.append(root)
    ends = []
    nb = 6
    for i in range(nb):
        a = i / nb * math.tau + rng.uniform(-0.3, 0.3)
        reach = height * rng.uniform(0.28, 0.4) * spread
        up = height * rng.uniform(0.22, 0.42)
        mid = g2b(gx + math.cos(a) * reach * 0.45, trunk_top + up * 0.45, gz + math.sin(a) * reach * 0.45)
        end = g2b(gx + math.cos(a) * reach, trunk_top + up, gz + math.sin(a) * reach)
        b = hq.tube_curve(name + "_branch", [tuple(g2b(gx, trunk_top - 0.5, gz)), tuple(mid), tuple(end)],
                          height * 0.03, bark)
        for p, r in zip(b.data.splines[0].points, (1.0, 0.7, 0.35)):
            p.radius = r
        objs.append(b)
        ends.append(end)
    crown_c = g2b(gx, trunk_top + height * 0.3, gz)
    for i in range(clumps):
        if i < len(ends) * 3:
            c = ends[i % len(ends)] + Vector((rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(-0.3, 1.0))) * height * 0.08
        else:
            d = Vector((rng.gauss(0, 1), rng.gauss(0, 1), rng.gauss(0, 0.6)))
            d.normalize()
            c = crown_c + Vector((d.x * height * 0.36 * spread, d.y * height * 0.36 * spread, d.z * height * 0.22))
        r = height * rng.uniform(0.06, 0.1)
        o = rock(name + "_leaf", c, r, leaf, rng, squash=(1, 1, 0.8), detail=3, strength=0.9, noise=0.22)
        leafy(o, leaf_card(leaf), int(220 * (r / (height * 0.08)) ** 2), r * 0.32)
        objs.append(o)
    return objs


_LEAF_CARDS = {}


def leaf_card(mat, width=0.42):
    """One small, slightly cupped leaf (instanced by particles). Hidden itself, far below the scene.
    width 0.42 = broad leaf; about 0.1 = bamboo leaf."""
    key = f"{mat.name}_{width}"
    if key in _LEAF_CARDS:
        return _LEAF_CARDS[key]
    bm = bmesh.new()
    n = 8
    vs = [bm.verts.new((0.0, 0.0, 0.0))]
    for j in range(n + 1):
        t = j / n
        w = math.sin(t ** 0.7 * math.pi) * width
        vs.append(bm.verts.new((t, w, -0.12 * (w / width) ** 2 * width / 0.42 - 0.1 * t * t)))
    for j in range(n + 1):
        t = 1 - j / n
        w = -math.sin(t ** 0.7 * math.pi) * width
        vs.append(bm.verts.new((t, w, -0.12 * (w / width) ** 2 * width / 0.42 - 0.1 * t * t)))
    rim = vs[1:]
    bm.faces.new(rim[:-1])
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    o = hq.mesh_obj("leafcard_" + key, bm, [mat], smooth=True)
    o.location = (0, 0, -500)
    o.hide_render = True
    _LEAF_CARDS[key] = o
    return o


def leafy(obj, card, count, size):
    """Cover a foliage clump with instanced leaf cards (hair particles, random rotation)."""
    mod = obj.modifiers.new("leaves", "PARTICLE_SYSTEM")
    ps = mod.particle_system.settings
    ps.type = "HAIR"
    ps.count = max(20, count)
    ps.hair_length = size
    ps.emit_from = "FACE"
    ps.use_emit_random = True
    ps.render_type = "OBJECT"
    ps.instance_object = card
    ps.particle_size = size
    ps.size_random = 0.5
    ps.use_advanced_hair = True
    ps.use_rotations = True
    ps.rotation_mode = "NOR"
    ps.rotation_factor_random = 0.7
    ps.phase_factor_random = 2.0
    ps.use_rotation_instance = True
    mod.particle_system.seed = hash(obj.name) % 1000


def bush(name, center, size, leaf, rng):
    o = rock(name, center, size, leaf, rng, squash=(1, 1, 0.7), detail=3, strength=0.8, noise=0.3)
    leafy(o, leaf_card(leaf), int(160 * size * size), size * 0.28)
    return o


def grass_mat(name, base, tip, tip2=None):
    """Blade colour runs from a dark base to a light tip (instance object Z), hue varies per blade."""
    m = hq.pbr(name, tip, rough=0.55, sheen=0.4)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = lp.hex_rgba(base)
    oi = nt.nodes.new("ShaderNodeObjectInfo")
    tipmix = nt.nodes.new("ShaderNodeMix")
    tipmix.data_type = "RGBA"
    tipmix.inputs["A"].default_value = lp.hex_rgba(tip)
    tipmix.inputs["B"].default_value = lp.hex_rgba(tip2 or tip)
    nt.links.new(oi.outputs["Random"], tipmix.inputs["Factor"])
    # Large soft patches: some areas sun-yellowed, some deeper green.
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    patch = nt.nodes.new("ShaderNodeTexNoise")
    patch.inputs["Scale"].default_value = 0.045
    patch.inputs["Detail"].default_value = 2.0
    nt.links.new(geo.outputs["Position"], patch.inputs["Vector"])
    pr = nt.nodes.new("ShaderNodeMapRange")
    pr.inputs["From Min"].default_value = 0.35
    pr.inputs["From Max"].default_value = 0.65
    nt.links.new(patch.outputs["Fac"], pr.inputs["Value"])
    pmix = nt.nodes.new("ShaderNodeMix")
    pmix.data_type = "RGBA"
    nt.links.new(pr.outputs[0], pmix.inputs["Factor"])
    pmix.inputs["A"].default_value = lp.hex_rgba(base)
    nt.links.new(tipmix.outputs["Result"], pmix.inputs["B"])
    lift = nt.nodes.new("ShaderNodeMix")
    lift.data_type = "RGBA"
    lift.inputs["Factor"].default_value = 0.55
    nt.links.new(tipmix.outputs["Result"], lift.inputs["A"])
    nt.links.new(pmix.outputs["Result"], lift.inputs["B"])
    nt.links.new(lift.outputs["Result"], mix.inputs["B"])
    nt.links.new(sep.outputs["X"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.1
    return m


def blade_card(mat, name="blade"):
    """A tapered, gently curved grass blade along +X (length 1), hidden far below."""
    bm = bmesh.new()
    segs = 5
    left, right = [], []
    for j in range(segs + 1):
        t = j / segs
        w = 0.045 * (1 - t) + 0.004
        bend = 0.18 * t * t
        left.append(bm.verts.new((t, -w, bend)))
        right.append(bm.verts.new((t, w, bend)))
    for j in range(segs):
        bm.faces.new((left[j], right[j], right[j + 1], left[j + 1]))
    o = hq.mesh_obj(name + "_" + mat.name, bm, [mat], smooth=True)
    o.location = (0, 0, -500)
    o.hide_render = True
    return o


def flower_card(petal_mat, heart_mat, name="flower"):
    """Five round petals and a heart on a short stem, along +X (stem 1 unit)."""
    bm = bmesh.new()
    res = bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=0.02, radius2=0.02, depth=1.0)
    for v in res["verts"]:
        v.co = Vector((v.co.z + 0.5, v.co.x, v.co.y))
    stem = hq.mesh_obj(name + "_stem", bm, [heart_mat])
    parts = [stem]
    for k in range(5):
        a = k / 5 * math.tau
        bm = bmesh.new()
        bmesh.ops.create_circle(bm, cap_ends=True, segments=10, radius=0.11)
        for v in bm.verts:
            v.co = Vector((1.0 + v.co.x * 0.25, math.cos(a) * 0.13 + v.co.x * math.cos(a) + v.co.y * -math.sin(a),
                           math.sin(a) * 0.13 + v.co.x * math.sin(a) + v.co.y * math.cos(a)))
        parts.append(hq.mesh_obj(name + "_petal", bm, [petal_mat], smooth=True))
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=0.06)
    for v in bm.verts:
        v.co.x += 1.03
    parts.append(hq.mesh_obj(name + "_heart", bm, [heart_mat], smooth=True))
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = name
    o.location = (0, 0, -500)
    o.hide_render = True
    return o


def scatter(ground_obj, card, count, size, size_random=0.4, tilt=0.12, group=None, seed=1, children=0, child_radius=0.3):
    """Upright instances (cards built along +X) over a ground mesh, density from a vertex group."""
    mod = ground_obj.modifiers.new(card.name, "PARTICLE_SYSTEM")
    psys = mod.particle_system
    ps = psys.settings
    ps.type = "HAIR"
    ps.count = count
    ps.hair_length = size
    ps.emit_from = "FACE"
    ps.use_emit_random = True
    ps.render_type = "OBJECT"
    ps.instance_object = card
    ps.particle_size = size
    ps.size_random = size_random
    ps.use_advanced_hair = True
    ps.use_rotations = True
    ps.rotation_mode = "GLOB_Z"
    ps.rotation_factor_random = tilt
    ps.phase_factor_random = 2.0
    ps.use_rotation_instance = True
    psys.seed = seed
    if group:
        psys.vertex_group_density = group
    if children:
        ps.child_type = "SIMPLE"
        ps.child_percent = children
        ps.child_size_random = 0.5
        ps.rendered_child_count = children
        ps.child_radius = child_radius
        ps.child_roundness = 0.6
    return mod


def road_weight_group(ground_obj, pts, name, inner, outer, center=None, radius=None, invert=False):
    """Vertex group: 0 on and near the road, 1 from `outer` metres away; optional cut-off radius."""
    vg = ground_obj.vertex_groups.new(name=name)
    for v in ground_obj.data.vertices:
        gx, gz = v.co.x, -v.co.y
        d = dist_to_path(pts, gx, gz)
        w = min(1.0, max(0.0, (d - inner) / max(0.01, outer - inner)))
        if invert:
            w = 1.0 - w
        if center is not None:
            r = math.hypot(gx - center[0], gz - center[1])
            w *= min(1.0, max(0.0, (radius - r) / 6.0))
        if w > 0:
            vg.add([v.index], w, "REPLACE")
    return vg


def road_samples(pts, step=0.5):
    """(along, lateral) of points every `step` metres along the whole path."""
    h = math.sqrt(0.5)
    out = []
    total = sum(abs(b[0] - a[0]) + abs(b[1] - a[1]) for a, b in zip(pts, pts[1:]))
    s = 0.0
    while s <= total:
        x, z = point_at(pts, s)
        out.append((h * (x + z), h * (z - x)))
        s += step
    return out


def hides_road(samples, gx, gz, y_top, half_width, y_base=0.0):
    """True if a thing at game (gx, gz), rising to y_top, would cover the road on screen.
    The camera looks down 40 degrees along +along: a point at height y shows up 1.19*y metres
    of along further up the screen, at the same lateral position."""
    h = math.sqrt(0.5)
    a0, l0 = h * (gx + gz), h * (gz - gx)
    k = math.cos(math.radians(40)) / math.sin(math.radians(40))
    reach = max(0.0, (y_top - y_base)) * k
    near = -half_width - 1.2
    for a, l in samples:
        if abs(l - l0) < half_width + 1.2 and near <= a - a0 <= reach + half_width + 1.2:
            return True
    return False


def roughen(obj, voxel=0.8, strength=1.0, noise_scale=4.0, keep_above=None, smooth=True):
    """Turn blocky geometry into natural rock: voxel remesh, then cloud-noise displacement.
    keep_above (Blender z): vertices above it are not displaced (keeps a walkable top flat)."""
    bpy.context.view_layer.objects.active = obj
    for m in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)
    rm = obj.modifiers.new("remesh", "REMESH")
    rm.mode = "VOXEL"
    rm.voxel_size = voxel
    bpy.ops.object.modifier_apply(modifier="remesh")
    if len(obj.data.materials) > 1:
        for p in obj.data.polygons:
            p.material_index = 1 if p.normal.z > 0.55 else 0
    tex = bpy.data.textures.new(obj.name + "_rough", "CLOUDS")
    tex.noise_scale = noise_scale
    tex.noise_depth = 3
    d = obj.modifiers.new("rough", "DISPLACE")
    d.texture = tex
    d.texture_coords = "GLOBAL"
    d.strength = strength
    if keep_above is not None:
        vg = obj.vertex_groups.new(name="rough")
        for v in obj.data.vertices:
            w = min(1.0, max(0.0, (keep_above - v.co.z) / 1.5))
            if w > 0:
                vg.add([v.index], w, "REPLACE")
        d.vertex_group = "rough"
    for p in obj.data.polygons:
        p.use_smooth = smooth
    return obj


def vol_cloud_mat(name="pal_cloud_volume", emission=0.5, density=1.6, scale=0.22, color=(1, 1, 1, 1)):
    """Volumetric cumulus: noise-eroded density inside a metaball hull, a little self-glow so
    shaded sides stay soft and bright."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Color"].default_value = color
    vol.inputs["Anisotropy"].default_value = 0.2
    vol.inputs["Emission Strength"].default_value = emission
    vol.inputs["Emission Color"].default_value = (1.0, 0.98, 0.97, 1)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    nz = nt.nodes.new("ShaderNodeTexNoise")
    nz.inputs["Scale"].default_value = scale
    nz.inputs["Detail"].default_value = 6.0
    nz.inputs["Roughness"].default_value = 0.6
    nt.links.new(tc.outputs["Object"], nz.inputs["Vector"])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = 0.45
    mr.inputs["From Max"].default_value = 0.7
    mr.inputs["To Max"].default_value = density
    nt.links.new(nz.outputs["Fac"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], vol.inputs["Density"])
    nt.links.new(vol.outputs[0], out.inputs["Volume"])
    return m


def vol_cloud(rng, center, size, mat, n=28, flat=0.6):
    mb = bpy.data.metaballs.new("cloud")
    mb.resolution = size * 0.12
    mb.render_resolution = size * 0.1
    for _ in range(n):
        e = mb.elements.new()
        e.co = (rng.uniform(-1, 1) * size, rng.uniform(-1, 1) * size * flat, abs(rng.gauss(0, 0.4)) * size * 0.7)
        e.radius = size * rng.uniform(0.35, 0.6)
    o = hq.link(bpy.data.objects.new("cloud", mb))
    o.location = center
    mb.materials.append(mat)
    o.visible_shadow = True
    return o


def proto(builder):
    """Build objects with `builder()` and gather them into an unlinked collection (for instancing)."""
    before = set(bpy.data.objects)
    builder()
    new = [o for o in bpy.data.objects if o not in before]
    coll = bpy.data.collections.new("proto")
    for o in new:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        coll.objects.link(o)
    return coll


def instance(coll, loc, scale=1.0, rot=0.0):
    e = bpy.data.objects.new("inst", None)
    e.instance_type = "COLLECTION"
    e.instance_collection = coll
    e.location = loc
    e.scale = (scale, scale, scale)
    e.rotation_euler = (0, 0, rot)
    bpy.context.scene.collection.objects.link(e)
    return e


def waterfall_mat(name="pal_waterfall"):
    """White water: streaks flowing along the fall (UV v), semi-transparent edges, faint glow."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    uv = nt.nodes.new("ShaderNodeUVMap")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs["UV"], sep.inputs[0])
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.wave_type = "BANDS"
    wave.bands_direction = "X"
    wave.inputs["Scale"].default_value = 18.0
    wave.inputs["Distortion"].default_value = 8.0
    wave.inputs["Detail"].default_value = 4.0
    nt.links.new(uv.outputs["UV"], wave.inputs["Vector"])
    edge = nt.nodes.new("ShaderNodeMath")
    edge.operation = "PINGPONG"
    edge.inputs[1].default_value = 0.5
    nt.links.new(sep.outputs["X"], edge.inputs[0])
    er = nt.nodes.new("ShaderNodeMapRange")
    er.inputs["From Max"].default_value = 0.2
    nt.links.new(edge.outputs[0], er.inputs["Value"])
    a = nt.nodes.new("ShaderNodeMath")
    a.operation = "MULTIPLY"
    wr = nt.nodes.new("ShaderNodeMapRange")
    wr.inputs["To Min"].default_value = 0.45
    nt.links.new(wave.outputs["Fac"], wr.inputs["Value"])
    nt.links.new(wr.outputs[0], a.inputs[0])
    nt.links.new(er.outputs[0], a.inputs[1])
    bs = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bs.inputs["Base Color"].default_value = lp.hex_rgba("#f4fbff")
    bs.inputs["Roughness"].default_value = 0.35
    bs.inputs["Emission Color"].default_value = lp.hex_rgba("#eaf7ff")
    bs.inputs["Emission Strength"].default_value = 0.35
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(a.outputs[0], mix.inputs[0])
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(bs.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def waterfall(name, top_g, top_y, bottom_y, width, out_dir, mat, n=40):
    """A sheet of falling water from (top_g, top_y) down to bottom_y, arcing outward along out_dir
    (game x, z unit vector); face it to the camera side."""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    gx, gz = top_g
    ox, oz = out_dir
    sx, sz = -oz, ox
    rows = []
    for i in range(n + 1):
        t = i / n
        y = top_y + (bottom_y - top_y) * t
        push = 7.0 * math.sqrt(t) + 9.0 * t
        w = width * (1 + 0.6 * t)
        cx, cz = gx + ox * push, gz + oz * push
        rows.append((bm.verts.new(g2b(cx - sx * w / 2, y, cz - sz * w / 2)),
                     bm.verts.new(g2b(cx + sx * w / 2, y, cz + sz * w / 2)), t))
    for (a0, a1, t0), (b0, b1, t1) in zip(rows, rows[1:]):
        f = bm.faces.new((a0, a1, b1, b0))
        for loop, uvv in zip(f.loops, ((0, t0), (1, t0), (1, t1), (0, t1))):
            loop[uvl].uv = uvv
    o = hq.mesh_obj(name, bm, [mat], smooth=True)
    o.visible_shadow = False
    return o


def save_and_render(name, target, look, portrait_scale=34.0, landscape_scale=36.0, wide_scale=None):
    out_dir = os.environ.get("HQ_BLEND_DIR", os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"))
    os.makedirs(out_dir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, f"hq_{name}.blend"))
    only = os.environ.get("HQ_ONLY", "")
    if only in ("", "portrait"):
        hq.render(os.path.join(lp.PREVIEWS_DIR, f"hq_{name}_portrait.png"), target, portrait_scale, 1080, 1920, look)
    if only in ("", "landscape"):
        hq.render(os.path.join(lp.PREVIEWS_DIR, f"hq_{name}_landscape.png"), target, landscape_scale, 1920, 1080, look)
    if wide_scale and only in ("", "wide"):
        hq.render(os.path.join(lp.PREVIEWS_DIR, f"hq_{name}_wide.png"), target, wide_scale, 1920, 1080, look)


def _sock(sockets, name):
    for s_ in sockets:
        if s_.name == name and getattr(s_, "enabled", True):
            return s_
    return sockets[name]


def gn_instance(name, coords, card, scale=(0.6, 1.4), random_rot=True, seed=7):
    """Instance `card` on every point of a vertex-only mesh (Geometry Nodes), random size and rotation.
    Cheap way to render 100k+ small things (petals, stars)."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(c) for c in coords], [], [])
    holder = hq.link(bpy.data.objects.new(name, me))
    ng = bpy.data.node_groups.new(name + "_gn", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N, L = ng.nodes, ng.links
    gi, go = N.new("NodeGroupInput"), N.new("NodeGroupOutput")
    m2p = N.new("GeometryNodeMeshToPoints")
    oi = N.new("GeometryNodeObjectInfo")
    oi.inputs["Object"].default_value = card
    if "As Instance" in oi.inputs:
        oi.inputs["As Instance"].default_value = True
    iop = N.new("GeometryNodeInstanceOnPoints")
    rs = N.new("FunctionNodeRandomValue")
    rs.data_type = "FLOAT"
    _sock(rs.inputs, "Min").default_value = scale[0]
    _sock(rs.inputs, "Max").default_value = scale[1]
    rs.inputs["Seed"].default_value = seed
    L.new(gi.outputs[0], m2p.inputs["Mesh"])
    L.new(m2p.outputs["Points"], iop.inputs["Points"])
    L.new(oi.outputs["Geometry"], iop.inputs["Instance"])
    L.new(_sock(rs.outputs, "Value"), iop.inputs["Scale"])
    if random_rot:
        rv = N.new("FunctionNodeRandomValue")
        rv.data_type = "FLOAT_VECTOR"
        _sock(rv.inputs, "Max").default_value = (6.2832, 6.2832, 6.2832)
        L.new(_sock(rv.outputs, "Value"), iop.inputs["Rotation"])
    L.new(iop.outputs["Instances"], go.inputs[0])
    holder.modifiers.new("inst", "NODES").node_group = ng
    return holder
