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
GROUND_Y = -9.0
SKETCH_FROM = 12.0      # along-distance ahead of the head where the world is still a sketch
H = math.sqrt(0.5)

LOOK = {
    "bloom": 0.35, "bloom_threshold": 0.88, "bloom_tint": (1.0, 0.97, 0.92),
    "contrast": 1.14, "pivot": 0.45, "saturation": 1.1, "gain": 1.3, "vignette": 0.12,
    "shadow_col": "#1f2a44", "split": 0.22,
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
    body = hq.rounded_box("house", (w, d, h), Vector((0, 0, h / 2)), 0.05, mat(rng.choice(("wall_a", "wall_a", "wall_c", "wall_c", "wall_d", "wall_e", "wall_b"))))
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


def apartment(M, w, d, h, sketch, ink, rng):
    """Small flat-roofed Tokyo apartment block (3-4 storeys) with balconies on the front."""
    def mat(key):
        return M["paper"] if sketch else M[key]
    objs = [hq.rounded_box("apt", (w, d, h), Vector((0, 0, h / 2)), 0.05, mat(rng.choice(("apt", "apt_b"))))]
    objs.append(hq.rounded_box("apt_parapet", (w + 0.2, d + 0.2, 0.3), Vector((0, 0, h + 0.15)), 0.03, mat("concrete")))
    floors = int(h // 2.9)
    for f in range(floors):
        z = 1.2 + f * 2.9
        objs.append(hq.rounded_box("apt_bal", (w * 0.92, 0.9, 1.0), Vector((0, -d / 2 - 0.45, z + 0.2)), 0.03, mat("concrete")))
        objs.append(hq.rounded_box("apt_win", (w * 0.8, 0.08, 1.5), Vector((0, -d / 2 - 0.02, z + 0.9)), 0.02, mat("glass")))
    if sketch:
        for o in objs:
            outline(o, ink, 0.06)
    return objs


def wires(M, bases, sketch):
    for a, b in zip(bases, bases[1:]):
        for off in (-0.7, 0.0, 0.7):
            p0 = a + Vector((0, off, 7.9))
            p1 = b + Vector((0, off, 7.9))
            mid = (p0 + p1) / 2 - Vector((0, 0, 0.7))
            hq.tube_curve("wire", [tuple(p0), tuple(mid), tuple(p1)], 0.025, M["paper"] if sketch else M["pole"])


def pole(M, base, top_y, sketch, ink):
    p = hq.tube_curve("pole", [tuple(base), tuple(Vector((base.x, base.y, top_y)))], 0.16,
                      M["paper"] if sketch else M["pole"])
    arm = hq.rounded_box("pole_arm", (2.2, 0.15, 0.15), Vector((base.x, base.y, top_y - 0.6)), 0.02,
                         M["paper"] if sketch else M["pole"])
    arm.rotation_euler = (0, 0, math.radians(90))
    return p


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    rng = random.Random(65)
    ink = ink_mat()
    M = {
        "paper": paper_mat(),
        "wall_a": hq.pbr("pal_wall_cream", "#e4e0d6", rough=0.8),
        "wall_b": hq.pbr("pal_wall_wood", "#8a6448", rough=0.8),
        "wall_c": hq.pbr("pal_wall_white", "#eeece6", rough=0.8),
        "wood": hq.pbr("pal_wood", "#6e4a33", rough=0.6),
        "roof": hq.pbr("pal_roof_grey", "#4a5060", rough=0.45),
        "roof_b": hq.pbr("pal_roof_charcoal", "#2c323e", rough=0.4),
        "roof_c": hq.pbr("pal_roof_terracotta", "#3e4a5c", rough=0.5),
        "roof_d": hq.pbr("pal_roof_patina", "#555a60", rough=0.45),
        "roof_e": hq.pbr("pal_roof_brown", "#5e4034", rough=0.5),
        "wall_d": hq.pbr("pal_wall_bluegrey", "#c9cdd0", rough=0.8),
        "wall_e": hq.pbr("pal_wall_blush", "#d6d0c4", rough=0.8),
        "glass": hq.pbr("pal_glass_dark", "#3f5466", rough=0.1, coat=1.0),
        "pole": hq.pbr("pal_pole", "#9a9a9a", rough=0.5),
        "asphalt": sc.stone_mat("pal_asphalt", "#5f626a", "#52555c", rough=0.9, scale=0.8, bump=0.1),
        "terrace": sc.strata_mat("pal_stone_wall", ["#8f897e", "#a39c8f", "#7a756b"], scale=1.2, distortion=0.3),
        "garden": sc.stone_mat("pal_garden", "#4f8a34", "#3f7a2c", rough=0.9, scale=0.2),
        "sakura": sc.leaf_mat("pal_sakura", "#f4c2d2", "#e8a8bf"),
        "bark": hq.pbr("pal_bark", "#6a4e44", rough=0.8),
        "sea": hq.pbr("pal_sea", "#2f6fb0", rough=0.08, coat=0.6),
    }
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # Tokyo residential grid (Jerry 2026-12-14): flat, orderly blocks of two-storey houses with a few
    # small apartment blocks, narrow lanes, utility poles; the line runs on an elevated viaduct above.
    M["lane"] = sc.stone_mat("pal_lane", "#6a6c72", "#5e6066", rough=0.9, scale=0.6, bump=0.08)
    M["concrete"] = hq.pbr("pal_concrete", "#b9b6ae", rough=0.8)
    M["apt"] = hq.pbr("pal_apartment", "#d8d4cc", rough=0.8)
    M["apt_b"] = hq.pbr("pal_apartment_b", "#b8b2a6", rough=0.8)
    bpy.ops.mesh.primitive_plane_add(size=900, location=g2b(hx, GROUND_Y, hz))
    bpy.context.active_object.data.materials.append(M["lane"])
    # Viaduct: a deck under the road and round columns every 12 m.
    for s_ in range(-40, 130, 12):
        x, z = sc.point_at(pts, max(0.0, s_))
        c = g2b(x, (GROUND_Y + STREET_Y) / 2 - 0.3, z)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.9, depth=STREET_Y - GROUND_Y - 0.6, location=c, vertices=24)
        bpy.context.active_object.data.materials.append(M["paper"] if s_ - head[0] > SKETCH_FROM else M["concrete"])
    # Street grid on the world axes, so the lanes run diagonally across the frame (like a real city
    # seen from above). Blocks: 4 lots x 2 rows, 5 m lanes between blocks.
    LOT_X, LOT_Z, LANE = 7.5, 8.5, 5.0
    BLOCK_X = 4 * LOT_X + LANE
    BLOCK_Z = 2 * LOT_Z + LANE
    n = 0
    x0 = math.floor((hx - 170) / BLOCK_X) * BLOCK_X
    z0 = math.floor((hz - 170) / BLOCK_Z) * BLOCK_Z
    for ix in range(int(340 / BLOCK_X) + 1):
        for iz in range(int(340 / BLOCK_Z) + 1):
            for row in (0, 1):
                skip_next = False
                for k in range(4):
                    if skip_next:
                        skip_next = False
                        continue
                    gx = x0 + ix * BLOCK_X + k * LOT_X + LOT_X / 2
                    gz = z0 + iz * BLOCK_Z + row * LOT_Z + LOT_Z / 2
                    da_, dl_ = to_along_lat(gx, gz)
                    if not (-95 < da_ - head[0] < 140 and abs(dl_ - head[1]) < 125):
                        continue
                    if sc.dist_to_path(pts, gx, gz) < 6.0:
                        continue
                    r = rng.random()
                    if r < 0.06:
                        continue      # an empty lot: a tiny garden or parking space
                    apt = r > 0.88 and k < 3
                    if apt:
                        cx_ = gx + LOT_X / 2
                        w, dd, hh = 2 * LOT_X - 1.0, LOT_Z - 1.0, rng.choice((8.8, 11.6))
                    else:
                        cx_ = gx
                        w, dd, hh = rng.uniform(5.9, 6.5), rng.uniform(6.6, 7.2), rng.uniform(5.6, 6.2)
                    top = GROUND_Y + hh + (0.3 if apt else 2.2)
                    if top > STREET_Y - 0.6 and sc.hides_road(samples, cx_, gz, top, w * 0.6):
                        if apt:
                            apt, cx_ = False, gx
                            w, dd, hh = rng.uniform(5.9, 6.5), rng.uniform(6.6, 7.2), rng.uniform(5.6, 6.2)
                            top = GROUND_Y + hh + 2.2
                        if top > STREET_Y - 0.6 and sc.hides_road(samples, cx_, gz, top, w * 0.6):
                            continue
                    sketch = da_ - head[0] > SKETCH_FROM
                    objs = (apartment if apt else house)(M, w, dd, hh, sketch, ink, rng)
                    skip_next = apt
                    empty = bpy.data.objects.new("house_root", None)
                    hq.link(empty)
                    for o in objs:
                        o.parent = empty
                    empty.location = g2b(cx_, GROUND_Y, gz)
                    empty.rotation_euler = (0, 0, 0.0 if row == 0 else math.pi)
                    n += 1
    print("HOUSES", n)

    # Utility poles along every other lane, wires sagging between them.
    for iz in range(0, int(340 / BLOCK_Z) + 1, 2):
        gz = z0 + iz * BLOCK_Z + 2 * LOT_Z + 1.0
        line_pts, sk = [], False
        for j in range(int(340 / 10.0)):
            gx = x0 + j * 10.0
            da_, dl_ = to_along_lat(gx, gz)
            ok = -95 < da_ - head[0] < 140 and abs(dl_ - head[1]) < 125
            if not ok or sc.dist_to_path(pts, gx, gz) < 4.0 or sc.hides_road(samples, gx, gz, GROUND_Y + 8.4, 0.6):
                if len(line_pts) > 1:
                    wires(M, line_pts, sk)
                line_pts = []
                continue
            sk = da_ - head[0] > SKETCH_FROM
            base = g2b(gx, GROUND_Y, gz)
            pole(M, base, GROUND_Y + 8.4, sk, ink)
            line_pts.append(base)
        if len(line_pts) > 1:
            wires(M, line_pts, sk)

    sketchify(M["lane"], head[0] + SKETCH_FROM)
    px, pz = rel(head, 60, -4)
    sc.light_pillar(px, pz, GROUND_Y, height=400, radius=2.2, color="#fff6e8", strength=6.0)
    sc.motes(rng, 60, along=(head[0] - 25, head[0] + 30), lat=(head[1] - 15, head[1] + 15), height=(0.5, 10),
             color="#fff0f4", strength=5.0)
    sc.sky_and_sun(sky="#4a7fd6", sky_strength=0.6, sun="#ffeccc", sun_energy=5.2, toward=(0.3, 1.0), elevation=40)
    sc.height_fog("#9ab8e6", -8.0, GROUND_Y - 30, max_f=0.2, skip=("pal_road", "pal_line", "pal_mote", "pal_beam", "pal_ink"))
    sc.save_and_render("rebuild", target, LOOK, wide_scale=110.0)


main()
