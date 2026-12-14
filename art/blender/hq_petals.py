"""Final drop, memory 1 (bars 73-76), high quality: the petal vortex.

The road crosses a floating pale deck over a vast funnel of magenta petals: tens of thousands of
real petal cards wheel in three spiral arms down to a glowing core 80 m below. A ring of rock
islands carrying giant cherry trees stands around the rim.

blender -b -P hq_petals.py      (env: HQ_BLEND_DIR, HQ_ONLY, HQ_PCT, HQ_SAMPLES, HQ_PETALS)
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
H = math.sqrt(0.5)
PETALS = int(os.environ.get("HQ_PETALS", "120000"))
CORE_Y = -42.0
RIM_R = 110.0

LOOK = {
    "bloom": 0.85, "bloom_threshold": 0.7, "bloom_tint": (1.0, 0.85, 0.95),
    "haze": "#f6c9e2", "haze_from": 0.45, "haze_max": 0.2,
    "shadow_tint": (0.92, 0.86, 1.0), "vignette": 0.12, "saturation": 1.3,
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def rel(head, da, dl):
    return at(head[0] + da, head[1] + dl)


def petal_card(name, mat):
    """A cupped, pointed-oval petal, 1 m long, with a notch at the tip (cherry petal)."""
    bm = bmesh.new()
    nu, nv = 10, 6
    grid = []
    for i in range(nu + 1):
        u = i / nu
        half = 0.32 * math.sin(math.pi * min(1.0, u * 1.08)) ** 0.8 + 0.01
        notch = 0.06 * max(0.0, 1 - abs(u - 1.0) * 12)
        row = []
        for j in range(nv + 1):
            v = (j / nv) * 2 - 1
            y = v * half
            x = u - 0.5 - notch * (1 - abs(v))
            z = 0.12 * v * v + 0.06 * math.sin(math.pi * u)
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    o = hq.mesh_obj(name, bm, [mat], smooth=True)
    o.location = (0, 0, -5000)
    o.hide_render = True
    return o


def petal_mat(name, tip, base):
    """Petal: deeper colour at the base, light tip, soft back-light translucency."""
    m = hq.pbr(name, tip, rough=0.45, sheen=0.6)
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -0.5
    mr.inputs["From Max"].default_value = 0.4
    nt.links.new(sep.outputs["X"], mr.inputs["Value"])
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = lp.hex_rgba(base)
    mix.inputs["B"].default_value = lp.hex_rgba(tip)
    nt.links.new(mr.outputs[0], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.35
    return m


def _sock(sockets, name):
    for s in sockets:
        if s.name == name and getattr(s, "enabled", True):
            return s
    return sockets[name]


def instance_points(name, coords, card, scale=(0.6, 1.4), yaws=None):
    """Instance `card` on every point of a vertex-only mesh with random size (Geometry Nodes). Rotation is
    random, or, with `yaws`, aligned to the flow (yaw about Z) with a random tilt."""
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(c) for c in coords], [], [])
    if yaws is not None:
        at_ = me.attributes.new("yaw", "FLOAT", "POINT")
        at_.data.foreach_set("value", list(yaws))
    holder = hq.link(bpy.data.objects.new(name, me))
    ng = bpy.data.node_groups.new(name + "_gn", "GeometryNodeTree")
    ng.interface.new_socket(name="Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    ng.interface.new_socket(name="Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N = ng.nodes
    gi, go = N.new("NodeGroupInput"), N.new("NodeGroupOutput")
    m2p = N.new("GeometryNodeMeshToPoints")
    oi = N.new("GeometryNodeObjectInfo")
    oi.inputs["Object"].default_value = card
    if "As Instance" in oi.inputs:
        oi.inputs["As Instance"].default_value = True
    iop = N.new("GeometryNodeInstanceOnPoints")
    rv = N.new("FunctionNodeRandomValue")
    rv.data_type = "FLOAT_VECTOR"
    _sock(rv.inputs, "Max").default_value = (6.2832, 6.2832, 6.2832)
    rs = N.new("FunctionNodeRandomValue")
    rs.data_type = "FLOAT"
    _sock(rs.inputs, "Min").default_value = scale[0]
    _sock(rs.inputs, "Max").default_value = scale[1]
    rs.inputs["Seed"].default_value = 7
    L = ng.links
    L.new(gi.outputs[0], m2p.inputs["Mesh"])
    L.new(m2p.outputs["Points"], iop.inputs["Points"])
    L.new(oi.outputs["Geometry"], iop.inputs["Instance"])
    if yaws is None:
        L.new(_sock(rv.outputs, "Value"), iop.inputs["Rotation"])
    else:
        na = N.new("GeometryNodeInputNamedAttribute")
        na.data_type = "FLOAT"
        na.inputs["Name"].default_value = "yaw"
        comb = N.new("ShaderNodeCombineXYZ")
        tilts = []
        for k in range(2):
            t = N.new("FunctionNodeRandomValue")
            t.data_type = "FLOAT"
            _sock(t.inputs, "Min").default_value = -0.8
            _sock(t.inputs, "Max").default_value = 0.8
            t.inputs["Seed"].default_value = 11 + k
            tilts.append(t)
        L.new(_sock(tilts[0].outputs, "Value"), comb.inputs["X"])
        L.new(_sock(tilts[1].outputs, "Value"), comb.inputs["Y"])
        L.new(_sock(na.outputs, "Attribute"), comb.inputs["Z"])
        L.new(comb.outputs[0], iop.inputs["Rotation"])
    L.new(_sock(rs.outputs, "Value"), iop.inputs["Scale"])
    L.new(iop.outputs["Instances"], go.inputs[0])
    mod = holder.modifiers.new("petals", "NODES")
    mod.node_group = ng
    return holder


def vortex_points(rng, center, n, road_samples):
    """Points along three logarithmic spiral arms on a funnel, plus a looser haze between arms."""
    cx, cz = center
    pts, yaws = [], []
    while len(pts) < n:
        u = rng.random()
        r = 4.0 + (RIM_R - 4.0) * u ** 0.85
        depth = (1 - r / RIM_R) ** 1.6
        y = -6.0 + (CORE_Y + 6.0) * depth + rng.gauss(0, 0.6 + r * 0.02)
        if rng.random() < 0.88:
            arm = rng.randrange(4)
            th = arm * math.tau / 4 + 2.6 * math.log(r / 4.0) + rng.gauss(0, 0.06 + 0.13 * u * u)
        else:
            th = rng.uniform(0, math.tau)
        x, z = cx + math.cos(th) * r, cz + math.sin(th) * r
        if y > -2.5:
            continue
        pts.append(g2b(x, y, z))
        # Flow tangent (spinning anticlockwise on screen), in Blender's XY plane, plus the inward pull.
        yaws.append(math.atan2(-math.cos(th), -math.sin(th)) - 0.35 + rng.gauss(0, 0.25))
    return pts, yaws


def main():
    lp.reset_scene()
    hq.cycles(samples=128)
    bpy.context.scene.cycles.volume_bounces = 1
    rng = random.Random(73)
    M = {
        "deck": hq.pbr("pal_deck_pearl", "#fbeef5", rough=0.3, coat=0.4),
        "deck_edge": hq.pbr("pal_deck_gold", "#efc27a", rough=0.25, metal=1.0),
        "rock": sc.strata_mat("pal_rim_rock", ["#b98ab6", "#d6a6c6", "#9e7aa8", "#e2b8cf", "#a985b8"], scale=0.12,
                              distortion=2.0),
        "moss": sc.stone_mat("pal_rim_moss", "#d58fb8", "#c47aa8", rough=0.9, scale=0.3),
        "bark": hq.pbr("pal_bark_dark", "#5d4250", rough=0.8),
        "sakura": sc.leaf_mat("pal_sakura_deep", "#ff8fc2", "#ffc4de"),
        "sakura2": sc.leaf_mat("pal_sakura_white", "#ffd6e8", "#fff1f7"),
        "core": hq.pbr("pal_core", "#ff9fcf", emit="#ff8cc6", emit_strength=0.9),
    }
    petal_mats = [petal_mat("pal_petal_magenta", "#ff6fb4", "#e0287f"),
                  petal_mat("pal_petal_pink", "#ffc4de", "#ff7fb6"),
                  petal_mat("pal_petal_white", "#fff4f8", "#ffc0da")]
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    samples = sc.road_samples(pts)
    target, _ = sc.road_and_line(HEAD_AT, road_m, line_m, pts=pts)
    hx, hz = sc.point_at(pts, HEAD_AT)
    head = to_along_lat(hx, hz)

    # Floating pearl deck under the road with a thin gold edge.
    rects = []
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        rects.append((x0 - 1.8, x1 + 1.8, z0 - 1.8, z1 + 1.8))
    sc.union_slab("deck", rects, -1.4, -0.36, M["deck"], 0.12)
    sc.union_slab("deck_edge", [(r[0] - 0.25, r[1] + 0.25, r[2] - 0.25, r[3] + 0.25) for r in rects], -1.65, -1.35,
                  M["deck_edge"], 0.06)

    # The vortex, centred a little up-screen of the head so the road passes over its eye.
    center = rel(head, 30.0, 6.0)
    coords, yaws = vortex_points(rng, center, PETALS, samples)
    third = len(coords) // 3
    for k, pm in enumerate(petal_mats):
        card = petal_card(f"petal_{k}", pm)
        instance_points(f"vortex_{k}", coords[k * third:(k + 1) * third], card, scale=(0.4, 0.9),
                        yaws=yaws[k * third:(k + 1) * third])
    # A few petals drifting around the road itself, never in front of it.
    drift = []
    for _ in range(4000):
        if len(drift) >= 260:
            break
        da, dl = rng.uniform(-30, 40), rng.uniform(-22, 22)
        gx, gz = rel(head, da, dl)
        y = rng.uniform(-6, 7)
        if sc.dist_to_path(pts, gx, gz) < 1.6:
            continue
        if y > -0.4 and sc.hides_road(samples, gx, gz, y + 0.4, 0.6):
            continue
        drift.append(g2b(gx, y, gz))
    card = petal_card("petal_drift", petal_mats[0])
    instance_points("drift", drift, card, scale=(0.35, 0.7))

    # Glowing core at the bottom of the funnel.
    cx, cz = center
    bpy.ops.mesh.primitive_uv_sphere_add(radius=6.0, location=g2b(cx, CORE_Y - 3, cz), segments=48, ring_count=24)
    core = bpy.context.active_object
    core.data.materials.append(M["core"])
    hq.smooth_shade(core)
    ld = bpy.data.lights.new("core_light", "POINT")
    ld.energy = 30000.0
    ld.color = lp.hex_rgba("#ffb8dc")[:3]
    ld.shadow_soft_size = 6.0
    lo = hq.link(bpy.data.objects.new("core_light", ld))
    lo.location = g2b(cx, CORE_Y + 8, cz)

    # Rim: rock islands with giant cherry trees.
    placed, tries = [], 0
    while len(placed) < 14 and tries < 3000:
        tries += 1
        th = rng.uniform(0, math.tau)
        rr = rng.uniform(48, RIM_R + 25)
        gx, gz = cx + math.cos(th) * rr, cz + math.sin(th) * rr
        R = rng.uniform(6, 13)
        top = rng.uniform(-16, -4)
        if any(math.hypot(gx - p[0], gz - p[1]) < R + p[2] + 3 for p in placed):
            continue
        if sc.dist_to_path(pts, gx, gz) < R + 8:
            continue
        if sc.hides_road(samples, gx, gz, top, R * 1.2):
            top = -16.0
        m = sc.mesa("rim", (gx, gz), top - 38, R, 38, M["rock"], rng, layers=7, n=72, top_mat=M["moss"], bevel=0)
        sc.roughen(m, voxel=max(0.6, R / 14), strength=R * 0.06, noise_scale=R * 0.3, keep_above=g2b(0, top - 0.5, 0).z)
        placed.append((gx, gz, R))
        for _ in range(rng.randint(1, 3)):
            a2, r2 = rng.uniform(0, math.tau), R * 0.5 * math.sqrt(rng.random())
            tx, tz = gx + math.cos(a2) * r2, gz + math.sin(a2) * r2
            th_ = rng.uniform(14, 22)
            if sc.hides_road(samples, tx, tz, top + th_ * 1.1, th_ * 0.5):
                continue
            sc.big_tree("rim_sakura", (tx, tz), top - 0.2, th_, M["bark"], rng.choice((M["sakura"], M["sakura2"])),
                        rng, spread=1.25, clumps=90)
    print("RIM", len(placed), tries)

    sc.sky_and_sun(sky="#4a2a63", sky_strength=0.9, sun="#ffd9ea", sun_energy=3.2, toward=(0.6, 0.8), elevation=38)
    sc.height_fog("#a8569a", -12.0, CORE_Y, max_f=0.5, skip=("pal_road", "pal_line", "pal_core", "pal_deck"))
    sc.save_and_render("petals", target, LOOK, wide_scale=110.0)


main()
