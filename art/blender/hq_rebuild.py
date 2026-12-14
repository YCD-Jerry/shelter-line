"""Pre-drop "rebuild" (bars 65-72), high quality, "grand": a hillside town by the sea, coloured in as the line passes.

The road is a street along the crest of a hillside town. Two-storey houses stand on stone-walled
terraces that step down on both sides toward the sea far below; utility poles and sakura trees line
the way; a light pillar falls at the end of the street. Ahead of the line the town is still a white
pencil sketch (white paper surfaces with ink outlines); behind it, everything has its colour.

blender -b -P hq_rebuild.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES)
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
STREET_Y = -0.4
SEA_Y = -48.0
SKETCH_FROM = 12.0      # along-distance ahead of the head where the world is still a sketch
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.6, "bloom_threshold": 0.84, "bloom_tint": (1.0, 0.95, 0.96),
    "haze": "#dff1fb", "haze_from": 0.4, "haze_max": 0.3,
    "shadow_tint": (0.88, 0.9, 1.0), "vignette": 0.07, "saturation": 1.3,
    "shafts": ((0.3, 0.04, 0.07), (0.5, 0.06, 0.05)),
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def ink_mat():
    """Outline shell material: black where we see the shell's back faces, invisible elsewhere."""
    m = bpy.data.materials.new("pal_ink")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = lp.hex_rgba("#3a3d46")
    em.inputs["Strength"].default_value = 1.0
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(geo.outputs["Backfacing"], mix.inputs[0])
    nt.links.new(em.outputs[0], mix.inputs[1])
    nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])
    return m


def paper_mat():
    """White paper with pencil lines on every geometric edge (bevel-normal edge detection) and on
    silhouettes of round shapes (facing ratio)."""
    m = hq.pbr("pal_paper", "#fbfaf6", rough=0.9)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    bev = nt.nodes.new("ShaderNodeBevel")
    bev.samples = 8
    bev.inputs["Radius"].default_value = 0.12
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    nt.links.new(geo.outputs["Normal"], dot.inputs[0])
    nt.links.new(bev.outputs["Normal"], dot.inputs[1])
    edge = nt.nodes.new("ShaderNodeMapRange")
    edge.inputs["From Min"].default_value = 0.995
    edge.inputs["From Max"].default_value = 0.93
    nt.links.new(dot.outputs["Value"], edge.inputs["Value"])
    lw = nt.nodes.new("ShaderNodeLayerWeight")
    lw.inputs["Blend"].default_value = 0.12
    sil = nt.nodes.new("ShaderNodeMapRange")
    sil.inputs["From Min"].default_value = 0.75
    sil.inputs["From Max"].default_value = 0.95
    nt.links.new(lw.outputs["Facing"], sil.inputs["Value"])
    mx = nt.nodes.new("ShaderNodeMath")
    mx.operation = "MAXIMUM"
    nt.links.new(edge.outputs[0], mx.inputs[0])
    nt.links.new(sil.outputs[0], mx.inputs[1])
    col = nt.nodes.new("ShaderNodeMix")
    col.data_type = "RGBA"
    col.inputs["A"].default_value = lp.hex_rgba("#fbfaf6")
    col.inputs["B"].default_value = lp.hex_rgba("#4a4e58")
    nt.links.new(mx.outputs[0], col.inputs["Factor"])
    nt.links.new(col.outputs["Result"], bsdf.inputs["Base Color"])
    return m


def sketchify(m, along0, soft=4.0):
    """Blend a coloured material into pencil-on-paper beyond along0 (world along-distance)."""
    nt = m.node_tree
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    src = out.inputs["Surface"].links[0].from_socket
    paper = nt.nodes.new("ShaderNodeBsdfPrincipled")
    paper.inputs["Roughness"].default_value = 0.9
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    bev = nt.nodes.new("ShaderNodeBevel")
    bev.samples = 8
    bev.inputs["Radius"].default_value = 0.15
    dot = nt.nodes.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    nt.links.new(geo.outputs["Normal"], dot.inputs[0])
    nt.links.new(bev.outputs["Normal"], dot.inputs[1])
    edge = nt.nodes.new("ShaderNodeMapRange")
    edge.inputs["From Min"].default_value = 0.995
    edge.inputs["From Max"].default_value = 0.93
    nt.links.new(dot.outputs["Value"], edge.inputs["Value"])
    col = nt.nodes.new("ShaderNodeMix")
    col.data_type = "RGBA"
    col.inputs["A"].default_value = lp.hex_rgba("#fbfaf6")
    col.inputs["B"].default_value = lp.hex_rgba("#4a4e58")
    nt.links.new(edge.outputs[0], col.inputs["Factor"])
    nt.links.new(col.outputs["Result"], paper.inputs["Base Color"])
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    diff = nt.nodes.new("ShaderNodeMath")
    diff.operation = "SUBTRACT"
    nt.links.new(sep.outputs["X"], diff.inputs[0])
    nt.links.new(sep.outputs["Y"], diff.inputs[1])
    wob = nt.nodes.new("ShaderNodeTexNoise")
    wob.inputs["Scale"].default_value = 0.05
    nt.links.new(geo.outputs["Position"], wob.inputs["Vector"])
    wobs = nt.nodes.new("ShaderNodeMath")
    wobs.operation = "MULTIPLY_ADD"
    wobs.inputs[1].default_value = 14.0
    wobs.inputs[2].default_value = -7.0
    nt.links.new(wob.outputs["Fac"], wobs.inputs[0])
    diff2 = nt.nodes.new("ShaderNodeMath")
    nt.links.new(diff.outputs[0], diff2.inputs[0])
    nt.links.new(wobs.outputs[0], diff2.inputs[1])
    al = nt.nodes.new("ShaderNodeMapRange")
    al.inputs["From Min"].default_value = along0 / H
    al.inputs["From Max"].default_value = (along0 + soft) / H
    nt.links.new(diff2.outputs[0], al.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(al.outputs[0], mix.inputs[0])
    nt.links.new(src, mix.inputs[1])
    nt.links.new(paper.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs["Surface"])


def outline(o, ink, width=0.07):
    """(Kept for reference; the paper material now draws its own pencil lines.)"""
    return
    if len(o.data.materials) == 0:
        return
    o.data.materials.append(ink)
    sol = o.modifiers.new("outline", "SOLIDIFY")
    sol.thickness = width
    sol.offset = 1.0
    sol.use_flip_normals = True
    sol.use_rim = False
    sol.material_offset = len(o.data.materials) - 1


def roof_mesh(w, d, h, over):
    bm = bmesh.new()
    x0, x1, y0, y1 = -w / 2 - over, w / 2 + over, -d / 2 - over, d / 2 + over
    v = [bm.verts.new(p) for p in ((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0),
                                   (x0 + over * 0.5, 0, h), (x1 - over * 0.5, 0, h))]
    bm.faces.new((v[0], v[1], v[5], v[4]))
    bm.faces.new((v[2], v[3], v[4], v[5]))
    bm.faces.new((v[1], v[2], v[5]))
    bm.faces.new((v[3], v[0], v[4]))
    bm.faces.new((v[3], v[2], v[1], v[0]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def house(M, w, d, h, sketch, ink, rng):
    """Two-storey Japanese house at the origin (base z = 0), front facing -Y."""
    def mat(key):
        return M["paper"] if sketch else M[key]
    objs = []
    body = hq.rounded_box("house", (w, d, h), Vector((0, 0, h / 2)), 0.05, mat(rng.choice(("wall_a", "wall_b", "wall_c", "wall_d", "wall_e"))))
    objs.append(body)
    band = hq.rounded_box("band", (w + 0.15, d + 0.15, 0.35), Vector((0, 0, h * 0.52)), 0.03, mat("wood"))
    objs.append(band)
    bm = roof_mesh(w, d, rng.uniform(1.8, 2.6), 0.7)
    r = hq.mesh_obj("roof", bm, [mat(rng.choice(("roof", "roof", "roof_b", "roof_c", "roof_d", "roof_e")))])
    r.location = (0, 0, h)
    r.modifiers.new("thick", "SOLIDIFY").thickness = 0.25
    objs.append(r)
    for fl in (0.25, 0.72):
        for k in range(rng.randint(1, 3)):
            x = (k - 1) * w * 0.3 + rng.uniform(-0.3, 0.3)
            win = hq.rounded_box("win", (1.3, 0.1, 1.1), Vector((x, -d / 2 - 0.03, h * fl)), 0.02, mat("glass"))
            objs.append(win)
    if rng.random() < 0.5:
        bal = hq.rounded_box("balcony", (w * 0.6, 1.0, 0.9), Vector((0, -d / 2 - 0.5, h * 0.62)), 0.03, mat("wood"))
        objs.append(bal)
    if sketch:
        for o in objs:
            outline(o, ink, 0.06)
    return objs


def pole(M, base, top_y, sketch, ink):
    p = hq.tube_curve("pole", [tuple(base), tuple(Vector((base.x, base.y, top_y)))], 0.16,
                      M["paper"] if sketch else M["pole"])
    arm = hq.rounded_box("pole_arm", (2.2, 0.15, 0.15), Vector((base.x, base.y, top_y - 0.6)), 0.02,
                         M["paper"] if sketch else M["pole"])
    arm.rotation_euler = (0, 0, math.radians(45))
    return p


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(65)
    ink = ink_mat()
    M = {
        "paper": paper_mat(),
        "wall_a": hq.pbr("pal_wall_cream", "#f3e6cf", rough=0.8),
        "wall_b": hq.pbr("pal_wall_wood", "#d9b48a", rough=0.8),
        "wall_c": hq.pbr("pal_wall_white", "#f6f3ee", rough=0.8),
        "wood": hq.pbr("pal_wood", "#b5835a", rough=0.6),
        "roof": hq.pbr("pal_roof_grey", "#6b7280", rough=0.45),
        "roof_b": hq.pbr("pal_roof_charcoal", "#3f4a5c", rough=0.4),
        "roof_c": hq.pbr("pal_roof_terracotta", "#b4573e", rough=0.5),
        "roof_d": hq.pbr("pal_roof_patina", "#4f7a6a", rough=0.45),
        "roof_e": hq.pbr("pal_roof_brown", "#8a5a44", rough=0.5),
        "wall_d": hq.pbr("pal_wall_bluegrey", "#e3ebf0", rough=0.8),
        "wall_e": hq.pbr("pal_wall_blush", "#f2dcd0", rough=0.8),
        "glass": hq.pbr("pal_glass_dark", "#3f5466", rough=0.1, coat=1.0),
        "pole": hq.pbr("pal_pole", "#9a9a9a", rough=0.5),
        "asphalt": sc.stone_mat("pal_asphalt", "#8c8f96", "#7c7f86", rough=0.9, scale=0.8, bump=0.1),
        "terrace": sc.strata_mat("pal_stone_wall", ["#b9b3a8", "#cfc8bb", "#a8a296"], scale=1.2, distortion=0.3),
        "garden": sc.stone_mat("pal_garden", "#8cbf6a", "#76ab5c", rough=0.9, scale=0.2),
        "sakura": sc.leaf_mat("pal_sakura", "#ffc6d9", "#ffaecb"),
        "bark": hq.pbr("pal_bark", "#6a4e44", rough=0.8),
        "sea": hq.pbr("pal_sea", "#4fa8d8", rough=0.08, coat=0.6),
    }
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # Hillside: the street on the crest, terraces stepping down 3.2 m every 9 m on both sides.
    cx, cz = rel(head, 20, 0)
    g = sc.ground("hill", M["garden"], (cx, cz), 360, STREET_Y, amp=0.0, res=320)
    g.data.materials.append(M["terrace"])
    g.data.materials.append(M["asphalt"])
    ph = rng.uniform(0, 6.28)
    for v in g.data.vertices:
        gx, gz = v.co.x, -v.co.y
        d = sc.dist_to_path(pts, gx, gz)
        if d < 5.0:
            y = STREET_Y
        else:
            t = (d - 5.0) / 9.0 + 0.25 * math.sin(gx * 0.05 + ph) * math.cos(gz * 0.06)
            k = math.floor(t)
            f = t - k
            e = min(1.0, max(0.0, (f - 0.88) / 0.12))
            y = STREET_Y - 3.2 * (k + e) - 0.6
        v.co.z = max(y, SEA_Y - 3)
    g.data.update()
    for p in g.data.polygons:
        p.use_smooth = False
        if p.normal.z < 0.6:
            p.material_index = 1
        elif abs(p.center.z - STREET_Y) < 0.05:
            p.material_index = 2
    bpy.ops.mesh.primitive_plane_add(size=800, location=g2b(hx, SEA_Y, hz))
    bpy.context.active_object.data.materials.append(M["sea"])

    # Houses on the terraces, colour behind the sketch line, paper ahead of it.
    def floor_y(gx, gz):
        d = sc.dist_to_path(pts, gx, gz)
        if d < 5.0:
            return STREET_Y, d
        t = (d - 5.0) / 9.0 + 0.25 * math.sin(gx * 0.05 + ph) * math.cos(gz * 0.06)
        k = math.floor(t)
        f = t - k
        if f > 0.8:
            return None, d
        return STREET_Y - 3.2 * k - 0.6, d

    n, tries, spots = 0, 0, []
    while n < 360 and tries < 20000:
        tries += 1
        da, dl = rng.uniform(-50, 70), rng.uniform(-70, 70)
        gx, gz = rel(head, da, dl)
        y, d = floor_y(gx, gz)
        if y is None or d < 6.5:
            continue
        w, dd, hh = rng.uniform(5.5, 8.5), rng.uniform(5.5, 7.5), (rng.uniform(3.2, 3.8) if rng.random() < 0.25 else rng.uniform(5.2, 7.2))
        if any(math.hypot(gx - p[0], gz - p[1]) < (w + p[2]) * 0.62 for p in spots):
            continue
        roof_top = y + hh + 2.6
        if roof_top > -0.5 and sc.hides_road(samples, gx, gz, roof_top, w * 0.6):
            continue
        sketch = da > SKETCH_FROM
        objs = house(M, w, dd, hh, sketch, ink, rng)
        # Face the street: rotate so the front (-Y) points toward the nearest road point.
        al, la = to_along_lat(gx, gz)
        face = math.radians(45) if la > head[1] + (al - head[0]) * -0.15 else math.radians(225)
        empty = bpy.data.objects.new("house_root", None)
        hq.link(empty)
        for o in objs:
            o.parent = empty
        empty.location = g2b(gx, y, gz)
        empty.rotation_euler = (0, 0, face + rng.choice((0, math.pi / 2)) * 0)
        spots.append((gx, gz, w))
        n += 1
    print("HOUSES", n, tries)

    # Utility poles along the street with sagging wires, sakura trees on the terraces.
    poles = []
    for k, s_ in enumerate(range(0, 90, 11)):
        x, z = sc.point_at(pts, s_)
        a, l = to_along_lat(x, z)
        gx, gz = at(a, l + 3.6)
        if sc.dist_to_path(pts, gx, gz) < 2.5 or sc.hides_road(samples, gx, gz, 8.5, 0.6):
            continue
        sketch = a - head[0] > SKETCH_FROM
        base = g2b(gx, STREET_Y, gz)
        pole(M, base, 8.5, sketch, ink)
        poles.append((base, sketch))
    for (a, sa), (b, sb) in zip(poles, poles[1:]):
        for off in (-0.8, 0.0, 0.8):
            p0 = a + Vector((off * H, off * H, 7.9))
            p1 = b + Vector((off * H, off * H, 7.9))
            mid = (p0 + p1) / 2 - Vector((0, 0, 0.9))
            hq.tube_curve("wire", [tuple(p0), tuple(mid), tuple(p1)], 0.025, M["paper"] if sb else M["pole"])
    nt = 0
    for _ in range(4000):
        if nt >= 26:
            break
        da, dl = rng.uniform(-40, 60), rng.uniform(-45, 45)
        gx, gz = rel(head, da, dl)
        y, d = floor_y(gx, gz)
        if y is None or d < 5.5:
            continue
        if any(math.hypot(gx - p[0], gz - p[1]) < p[2] * 0.7 + 2 for p in spots):
            continue
        hgt = rng.uniform(6, 9)
        if y + hgt > -0.5 and sc.hides_road(samples, gx, gz, y + hgt, hgt * 0.45):
            continue
        before = set(bpy.data.objects)
        sc.big_tree("sakura", (gx, gz), y - 0.2, hgt, M["bark"], M["sakura"] if da <= SKETCH_FROM else M["paper"], rng,
                    clumps=40)
        if da > SKETCH_FROM:
            for o in set(bpy.data.objects) - before:
                if o.type == "MESH" and o.data.materials:
                    outline(o, ink, 0.05)
        nt += 1

    for key in ("garden", "terrace"):
        sketchify(M[key], head[0] + SKETCH_FROM)
    px, pz = rel(head, 60, -4)
    sc.light_pillar(px, pz, STREET_Y, height=400, radius=2.2, color="#fff6e8", strength=6.0)
    sc.motes(rng, 60, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 10),
             color="#fff0f4", strength=5.0)
    sc.sky_and_sun(sky="#a9d4f7", sky_strength=1.1, sun="#fff3e4", sun_energy=4.6, toward=(0.3, 1.0), elevation=40)
    sc.height_fog("#cfe8f8", -8.0, SEA_Y, max_f=0.45, skip=("pal_road", "pal_line", "pal_mote", "pal_beam", "pal_ink"))
    sc.save_and_render("rebuild", target, LOOK, wide_scale=110.0)


main()
