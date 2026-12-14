"""Pre-render the intro (wake, bars 1-8) for the playable slice, with Cycles.

Why plates instead of lightmapped models: the game camera is orthographic and never turns
(yaw 45 deg, pitch 40 deg). So the set is rendered once from exactly that direction, cut into
tiles, and the game draws the tiles on the road plane. Everything Cycles does survives
unchanged (bounce light, glass, volumetric clouds, fog, soft shadows), and a phone only has
to draw a few textured squares. Next to each colour tile we render a height map (game y of
the visible surface): along a view ray, height falls as depth grows, so height alone tells
the game whether the real-time line is in front of or behind the set, and where the line's
shadow lands on it.

Two lightings of the same set: night (bars 1-4) and morning (bars 5-8); the game crossfades.

Run from the repository root (Blender 5.2, no UI):
  blender -b -P game/slice/bake/bake_wake.py -- layout        quick overview with the road shown
  blender -b -P game/slice/bake/bake_wake.py -- full          height + night + day tiles + wide plates
  blender -b -P game/slice/bake/bake_wake.py -- full day      only some passes: height night day wide
then:  python game/slice/bake/pack_plates.py
Builders come from art/blender/hq_wake.py (read, never written); the road from chart/shelter.chart.json.
Raw renders go to %TEMP%/shelter-slice-raw (or SLICE_RAW).
"""
import math
import os
import random
import sys
import tempfile
import time

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import slice_layout as L  # noqa: E402

ART = os.path.join(L.REPO, "art", "blender")
sys.path.insert(0, ART)
RAW = os.environ.get("SLICE_RAW", os.path.join(tempfile.gettempdir(), "shelter-slice-raw"))
os.makedirs(RAW, exist_ok=True)

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
MODE = argv[0] if argv else "layout"
PASSES = set(argv[1:]) or {"height", "night", "day", "wide"}
SAMPLES = int(os.environ.get("SLICE_SAMPLES", "96"))

# The art script's builders, without running its main().
_src_path = os.path.join(ART, "hq_wake.py")
with open(_src_path, encoding="utf-8") as f:
    _src = f.read()
_src = _src.rstrip()
assert _src.endswith("main()"), "hq_wake.py layout changed: expected it to end with main()"
_src = _src[: -len("main()")]
W = {"__file__": _src_path, "__name__": "hq_wake_for_slice"}
exec(compile(_src, _src_path, "exec"), W)  # noqa: S102
hq, lp = W["hq"], W["lp"]
import hq_scene as sc  # noqa: E402

g2b = hq.g2b
CHART = L.load_chart()
PTS = L.path(CHART)
rng = random.Random(7)


def log(*a):
    print("[slice]", *a, flush=True)


def uw2xz(u, w):
    return L.H * (u - w), L.H * (u + w)


def path_xz():
    return [(x, z) for _, x, z in PTS]


def dist_path(x, z):
    return sc.dist_to_path(path_xz(), x, z)


# ---------------------------------------------------------------- the set
def place(o, x, y, z, k, rot=0.0):
    o.location = g2b(x, y, z)
    o.scale = (k, k, k)
    o.rotation_euler.z += rot
    return o


def build_furniture(M):
    k = L.K_FURN
    out = {}
    bed, mattress, (BL, BW, mtop) = W["build_bed"](M)
    col = mattress.modifiers.new("collision", "COLLISION")
    col.settings.thickness_outer = 0.12
    blanket = W["build_blanket"](M, mtop, BL, BW)
    hq.run_cloth([blanket], 70)
    blanket.modifiers.new("solid", "SOLIDIFY").thickness = 0.22
    hq.subsurf(blanket, 1)
    blanket.parent = bed
    mattress.modifiers.remove(mattress.modifiers["collision"])
    bx, bz = -2.7, -10.3
    place(bed, bx, L.FLOOR, bz, k, -math.pi / 2)
    out["bed"] = bed
    top_y = L.FLOOR + k * mtop
    heart = W["build_heart_pillow"](M)
    pillows = [heart]
    for _ in range(3):
        c = heart.copy()
        hq.link(c)
        pillows.append(c)
    for p, (ox, oz, rx) in zip(pillows, ((8.6, -5.65, -0.1), (8.6, -0.05, 0.05), (8.6, 5.55, 0.12))):
        p.rotation_euler = (0.95, 0, 0)
        place(p, bx + k * ox, top_y + 0.2 * k, bz + k * oz, k, -math.pi / 2 + rx)
    p = pillows[3]
    p.rotation_euler = (0.08, 0.05, 0)
    place(p, bx + k * -2.5, top_y + 0.5 * k, bz + k * -1.15, k, -3 * math.pi / 4 + 0.2)
    tab = W["build_tablet"](M)
    place(tab, -11.0, top_y + 0.15 * k, -4.2, k, 0.1)
    out["tablet"] = tab

    def put(builder, u, w, rot=0.0):
        x, z = uw2xz(u, w)
        o = builder(M)
        place(o, x, L.FLOOR, z, k, rot)
        return o

    out["nightstand"] = put(W["build_nightstand"], 30.0, 12.0, -math.pi / 2)
    put(W["build_books"], 22.0, -10.0, 0.4)
    put(W["build_books"], 64.0, -26.0, -0.3)
    put(W["build_books"], 6.0, 22.0, 1.1)
    put(W["build_plant"], 55.0, 6.0)
    put(W["build_plant"], 92.0, -2.0, 1.3)
    put(W["build_rug"], 42.0, -6.0)
    # More of the room along the road, so every gameplay frame has something in it.
    # Low things (below the road) may sit anywhere; tall ones only on the screen-left side,
    # which the road drifts away from.
    put(W["build_rug"], 86.0, -14.0, 0.6)
    put(W["build_books"], 34.0, -21.0, 2.0)
    put(W["build_books"], 101.0, -31.0, 0.9)
    put(W["build_books"], 47.0, 13.0, -0.7)
    put(W["build_plant"], 36.0, 15.0, 0.4)
    put(W["build_plant"], 76.0, 11.0, 2.2)
    put(W["build_plant"], 17.0, 9.0, 0.9)
    for u, w, rot in ((17.0, -13.0, 0.5), (50.0, -19.0, 2.1), (79.0, -24.0, -0.8), (60.0, 9.0, 1.4)):
        x, z = uw2xz(u, w)
        c = heart.copy()
        hq.link(c)
        c.rotation_euler = (0.0, 0.0, 0.0)
        place(c, x, L.FLOOR + 0.05, z, k, rot)
    # Pendant globes hang on cords from the dome lattice right above them.
    lamps = []
    r_globe = 0.15 * W["S"]
    for (u, w, y) in ((12.0, 16.0, 6.5), (70.0, 0.0, 7.5)):
        x, z = uw2xz(u, w)
        d = math.hypot(x - L.DOME_C[0], z - L.DOME_C[1])
        y_dome = L.FLOOR + math.sqrt(max(L.DOME_R ** 2 - d ** 2, 1.0)) - 1.0
        cord = (y_dome - y) / k - 2 * r_globe
        lamp = W["build_lamp"](M, cord)
        place(lamp, x, y, z, k)
        lamps.append((x, y + k * r_globe, z))
    out["lamps"] = lamps
    ns = out["nightstand"]
    nx, _, nz = ns.location.x, 0, -ns.location.y
    out["shade"] = (nx, L.FLOOR + k * (0.5 + 0.3) * W["S"], nz)
    return out


def build_structure(M):
    """Floor, dome and plinth: built by the art builders in their own units, then scaled and moved."""
    k = L.K_STRUCT
    root = hq.link(bpy.data.objects.new("struct_root", None))
    before = set(bpy.data.objects)
    W["build_floor"](M)
    dome = W["build_dome"](M)
    dx, dz = hq.at(*W["DOME_AT"])
    dome.location = g2b(dx, W["FLOOR_Y"], dz)
    W["build_plinth"](M)
    for o in set(bpy.data.objects) - before:
        if o.parent is None:
            o.parent = root
    ox, oz = hq.at(*W["DOME_AT"])
    root.scale = (k, k, k)
    root.location = g2b(L.DOME_C[0] - k * ox, L.FLOOR - k * W["FLOOR_Y"], L.DOME_C[1] - k * oz)
    bpy.context.view_layer.update()
    return dome


def open_dome(dome):
    """Cut a doorway in the lattice and glass where the road leaves the dome."""
    ex = L.exit_point(PTS)
    if not ex:
        return
    _, exx, exz = ex
    e = Vector(g2b(exx, 0.5, exz))
    # Once outside, the road is seen through the far half of the dome. Panels whose corners land on
    # that part of the road on screen are removed (a few, since the art dome's panels are large);
    # pack_plates.py checks that what is left never hides the line.
    pts = []
    b = ex[0] - 0.5
    while b <= L.END_BEAT + 0.2:
        x, z = L.at_beat(PTS, b)
        for y in (0.0, 1.0):
            pts.append(L.screen(x, y, z))
        b += 0.1

    def on_slit(wp):
        gx, gy, gz = wp.x, wp.z, -wp.y
        if gy < -1.0:
            return False
        sx, sy = L.screen(gx, gy, gz)
        return any(abs(sx - px) < 6.0 and abs(sy - py) < 6.0 for px, py in pts)

    for o in [dome] + [c for c in dome.children if c.name.startswith("dome_glass")]:
        mw = o.matrix_world
        bm = bmesh.new()
        bm.from_mesh(o.data)
        kill = [v for v in bm.verts if (mw @ v.co - e).length < 11.0 or on_slit(mw @ v.co)]
        bmesh.ops.delete(bm, geom=kill, context="VERTS")
        bm.to_mesh(o.data)
        bm.free()
    log("dome doorway at beat", round(ex[0], 2), (round(exx, 1), round(exz, 1)))


def island(name, cx, cz, top_y, R, depth, M, r2, voxel=None):
    return W["island"](name, (cx, cz), top_y, R, depth, M["isl_side"], M["isl_top"], r2, voxel=voxel)


def build_world(M, keep_out):
    """Cloud sea far below, drifting clouds, small floating islands; planters ring inside the rail."""
    k = L.K_STRUCT
    r2 = random.Random(8)
    cx, cz = L.DOME_C
    sea = sc.ground("cloud_sea", M["sea"], (cx + 60, cz + 60), 1700, -120.0 * k, amp=5.0 * k, freq=0.03 / k,
                    res=160, seed=3)
    for _ in range(70):
        a, rr = r2.uniform(0, math.tau), r2.uniform(60, 600)
        gx, gz = cx + 60 + math.cos(a) * rr, cz + 60 + math.sin(a) * rr
        sc.cumulus(r2, g2b(gx, -118 * k + r2.uniform(-6, 10), gz), r2.uniform(14, 34) * k, M["puff"], n=12)
    vm = sc.vol_cloud_mat("pal_cloud_volume", emission=0.45, density=1.2, scale=0.12 / k,
                          color=lp.hex_rgba("#fff4fa"))
    for u, w, y, s in ((-30, -110, -60, 22), (20, 120, -80, 26), (120, -140, -50, 20), (-60, 60, -110, 28),
                       (190, 40, -70, 22), (90, -200, -120, 28), (-90, -40, -130, 26), (170, -70, -95, 24)):
        x, z = uw2xz(u, w)
        sc.vol_cloud(r2, g2b(x, y, z), s, vm, flat=0.45)
    leaves = [sc.leaf_mat("pal_tree_pink", "#4f8f3a", "#6fae4a"), sc.leaf_mat("pal_tree_mint", "#3f7a34", "#5f9a44"),
              sc.leaf_mat("pal_tree_lilac", "#f4f0ec", "#e8e2dc")]
    bark = hq.pbr("pal_bark_pale", "#a98a86", rough=0.8)
    # (along, lateral, top y, radius): around the big island, and under the road once it leaves the dome.
    islets = [(-40, -100, -26, 15), (50, -125, -38, 18), (140, -95, -20, 14), (5, 115, -34, 16),
              (95, 120, -22, 15), (175, 60, -44, 18), (-70, 75, -55, 14), (-105, -35, -80, 12),
              (128, -48, -46, 13), (150, -6, -62, 15), (168, -52, -40, 11), (205, -20, -70, 16)]
    for u, w, top, R in islets:
        gx, gz = uw2xz(u, w)
        island("islet", gx, gz, top, R, R * 2.6, M, r2, voxel=max(0.5, R / 18))
        # Keep tree tops well below the road.
        th = min(R * r2.uniform(1.2, 1.6), -top - 6.0)
        sc.big_tree("islet_tree", (gx, gz), top - 0.2, th, bark, r2.choice(leaves), r2, spread=1.1, clumps=60)
        for _ in range(r2.randint(3, 6)):
            a, rr = r2.uniform(0, math.tau), R * 0.7 * math.sqrt(r2.random())
            sc.bush("islet_bush", g2b(gx + math.cos(a) * rr, top + 0.3, gz + math.sin(a) * rr),
                    r2.uniform(1.0, 2.2) * 1.3, r2.choice(leaves), r2)
    ring = L.DOME_R - 6.0
    for i in range(30):
        a = math.tau * i / 30 + 0.05
        gx, gz = cx + math.cos(a) * ring, cz + math.sin(a) * ring
        if dist_path(gx, gz) < 9.0 or any(math.hypot(gx - ox, gz - oz) < r for ox, oz, r in keep_out):
            continue
        bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1.9 * k, depth=2.2 * k,
                                            location=tuple(g2b(gx, L.FLOOR + 1.1 * k, gz)))
        pot = bpy.context.active_object
        pot.data.materials.append(M["marble"])
        hq.bevel(pot, 0.2 * k, 3)
        sc.bush("planter", g2b(gx, L.FLOOR + 3.4 * k, gz), r2.uniform(2.0, 2.8) * k, leaves[i % 3], r2)
    return sea


def fog(color, max_f):
    """Height haze (same idea as hq_scene.height_fog), recolourable between night and day."""
    y_clear, y_full = L.FLOOR - 50.0, -215.0
    for m in bpy.data.materials:
        if not m.use_nodes or m.name.startswith(("pal_road", "pal_line", "pal_mote", "slice_")):
            continue
        nt = m.node_tree
        em = nt.nodes.get("slice_fog")
        if em is None:
            out = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
            if out is None or not out.inputs["Surface"].links:
                continue
            src = out.inputs["Surface"].links[0].from_socket
            geo = nt.nodes.new("ShaderNodeNewGeometry")
            sep = nt.nodes.new("ShaderNodeSeparateXYZ")
            mr = nt.nodes.new("ShaderNodeMapRange")
            mr.name = "slice_fog_range"
            mr.inputs["From Min"].default_value = y_clear
            mr.inputs["From Max"].default_value = y_full
            mr.clamp = True
            em = nt.nodes.new("ShaderNodeEmission")
            em.name = "slice_fog"
            mix = nt.nodes.new("ShaderNodeMixShader")
            nt.links.new(geo.outputs["Position"], sep.inputs[0])
            nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
            nt.links.new(mr.outputs[0], mix.inputs[0])
            nt.links.new(src, mix.inputs[1])
            nt.links.new(em.outputs[0], mix.inputs[2])
            nt.links.new(mix.outputs[0], out.inputs["Surface"])
        em.inputs["Color"].default_value = lp.hex_rgba(color)
        nt.nodes["slice_fog_range"].inputs["To Max"].default_value = max_f


def road(show):
    rects = []
    for (_, x0, z0), (_, x1, z1) in zip(PTS, PTS[1:]):
        a0, a1 = sorted((x0, x1))
        c0, c1 = sorted((z0, z1))
        rects.append((a0 - 1.0, a1 + 1.0, c0 - 1.0, c1 + 1.0))
    mats = sc.road_mats()
    r = sc.union_slab("slice_road", rects, -0.35, 0.0, mats[0], 0.06)
    if not show:
        # Only its shadow goes into the plates; the game draws the road itself.
        for attr in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission",
                     "visible_volume_scatter"):
            setattr(r, attr, False)
    return r


def night_extras(M, furn, dome):
    """Moonlit night: the two pendant globes and the bedside lamp lit, glow stars on the dome glass."""
    objs = []
    bulb = hq.pbr("slice_bulb", "#fff3dc", emit="#ffcf8a", emit_strength=18.0)
    k2 = L.K_FURN ** 2
    for (x, y, z) in furn["lamps"]:
        c = g2b(x, y, z)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.45 * L.K_FURN, location=c)
        b = bpy.context.active_object
        b.data.materials.append(bulb)
        objs.append(b)
        ld = bpy.data.lights.new("globe", "POINT")
        ld.energy = 2500.0 * k2
        ld.color = lp.hex_rgba("#ffcf8a")[:3]
        ld.shadow_soft_size = 0.5 * L.K_FURN
        o = hq.link(bpy.data.objects.new("globe", ld))
        o.location = c
        objs.append(o)
    ld = bpy.data.lights.new("bedside", "POINT")
    ld.energy = 1800.0 * k2
    ld.color = lp.hex_rgba("#ffc47a")[:3]
    ld.shadow_soft_size = 1.0
    o = hq.link(bpy.data.objects.new("bedside", ld))
    o.location = g2b(*furn["shade"])
    objs.append(o)
    glass = next(c for c in dome.children if c.name.startswith("dome_glass"))
    star_m = hq.pbr("slice_glow_star", "#f6ffd0", emit="#eaffb0", emit_strength=1.5)
    bm = bmesh.new()
    r2 = random.Random(31)
    mw = glass.matrix_world
    polys = list(glass.data.polygons)
    for p in r2.sample(polys, min(220, len(polys))):
        n = (mw.to_3x3() @ p.normal).normalized()
        c = mw @ p.center - n * 0.5
        size = r2.uniform(0.7, 1.5) * L.K_STRUCT
        q = n.to_track_quat("Z", "Y")
        ring = []
        for kk in range(10):
            a = kk / 10 * math.tau + r2.uniform(0, 0.2)
            rr = size if kk % 2 == 0 else size * 0.45
            ring.append(bm.verts.new(c + q @ Vector((math.cos(a) * rr, math.sin(a) * rr, 0.0))))
        bm.faces.new(ring)
    o = hq.mesh_obj("glow_stars", bm, [star_m])
    o.visible_shadow = False
    objs.append(o)
    return objs


def set_night(on, extras, day_state):
    world = bpy.context.scene.world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    sun = bpy.data.objects["sun"]
    if on:
        bg.inputs["Color"].default_value = lp.hex_rgba("#130f26")
        bg.inputs["Strength"].default_value = 0.45
        sun.data.energy = 0.9
        sun.data.color = lp.hex_rgba("#b4c8ff")[:3]
        for name, col in (("pal_cloud_sea", "#1c1a38"), ("pal_cloud_puff", "#2a2848")):
            b = next(n for n in bpy.data.materials[name].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Base Color"].default_value = lp.hex_rgba(col)
            b.inputs["Emission Color"].default_value = lp.hex_rgba("#241f44")
        fog("#14112a", 0.5)
    else:
        bg.inputs["Color"].default_value, bg.inputs["Strength"].default_value = day_state["bg"]
        sun.data.energy, sun.data.color = day_state["sun"]
        for name, (bc, ec) in day_state["mats"].items():
            b = next(n for n in bpy.data.materials[name].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            b.inputs["Base Color"].default_value = bc
            b.inputs["Emission Color"].default_value = ec
        fog("#dcecf2", 0.3)
    for o in extras:
        o.hide_render = not on


def day_snapshot():
    world = bpy.context.scene.world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    sun = bpy.data.objects["sun"]
    mats = {}
    for name in ("pal_cloud_sea", "pal_cloud_puff"):
        b = next(n for n in bpy.data.materials[name].node_tree.nodes if n.type == "BSDF_PRINCIPLED")
        mats[name] = (tuple(b.inputs["Base Color"].default_value), tuple(b.inputs["Emission Color"].default_value))
    return {"bg": (tuple(bg.inputs["Color"].default_value), bg.inputs["Strength"].default_value),
            "sun": (sun.data.energy, tuple(sun.data.color)), "mats": mats}


# ---------------------------------------------------------------- camera and passes
def camera(sx, sy, w_px, h_px, ppm):
    scene = bpy.context.scene
    cam = scene.camera
    if cam is None:
        cd = bpy.data.cameras.new("slice_cam")
        cd.type = "ORTHO"
        cd.clip_start = 1.0
        cd.clip_end = 3000.0
        cam = hq.link(bpy.data.objects.new("slice_cam", cd))
        scene.camera = cam
    fwd = g2b(math.cos(L.PITCH) * L.H, -math.sin(L.PITCH), math.cos(L.PITCH) * L.H)
    gx, gz = L.ground_of_screen(sx, sy)
    cam.location = g2b(gx, 0.0, gz) - fwd * 400.0
    cam.rotation_euler = fwd.to_track_quat("-Z", "Y").to_euler()
    cam.data.ortho_scale = max(w_px, h_px) / ppm
    scene.render.resolution_x = w_px
    scene.render.resolution_y = h_px
    scene.render.resolution_percentage = 100


def height_material():
    m = bpy.data.materials.new("slice_height")
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mr = nt.nodes.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value = -12.8
    mr.inputs["From Max"].default_value = 12.8
    mr.clamp = True
    em = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    nt.links.new(sep.outputs["Z"], mr.inputs["Value"])
    nt.links.new(mr.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs[0], out.inputs["Surface"])
    return m


def render_to(path):
    scene = bpy.context.scene
    scene.render.filepath = path
    t = time.time()
    bpy.ops.render.render(write_still=True)
    log("rendered", os.path.basename(path), f"{time.time() - t:.0f}s")


def tile_pass(tag, tiles):
    size = L.TILE_PX + 2 * L.MARGIN_PX
    for i, j in tiles:
        p = os.path.join(RAW, f"{tag}_{i}_{j}.png")
        if os.environ.get("SLICE_SKIP_DONE") and os.path.exists(p):
            continue
        camera(*L.tile_center(i, j), size, size, L.PPM)
        render_to(p)


def height_pass(tiles, hide):
    scene = bpy.context.scene
    vs = scene.view_settings
    saved = (vs.view_transform, vs.look, vs.exposure, scene.cycles.samples, scene.cycles.use_denoising,
             bpy.context.view_layer.material_override)
    world = scene.world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg_saved = bg.inputs["Strength"].default_value
    try:
        vs.view_transform = "Raw"
    except TypeError:
        vs.view_transform = "Standard"
    log("height view transform:", vs.view_transform)
    vs.exposure = 0.0
    scene.cycles.samples = 4
    scene.cycles.use_denoising = False
    bg.inputs["Strength"].default_value = 0.0
    bpy.context.view_layer.material_override = height_material()
    hidden = []
    for o in bpy.data.objects:
        if o.type == "META" or any(o.name.startswith(h) for h in hide):
            if not o.hide_render:
                o.hide_render = True
                hidden.append(o)
    tile_pass("h", tiles)
    for o in hidden:
        o.hide_render = False
    bg.inputs["Strength"].default_value = bg_saved
    vs.view_transform = saved[0]
    try:
        vs.look = saved[1]
    except TypeError:
        pass
    vs.exposure, scene.cycles.samples, scene.cycles.use_denoising = saved[2], saved[3], saved[4]
    bpy.context.view_layer.material_override = saved[5]


def wide_pass(tag):
    wd = L.WIDE
    camera(wd["cx"], wd["cy"], int(wd["w"] * wd["ppm"]), int(wd["h"] * wd["ppm"]), wd["ppm"])
    render_to(os.path.join(RAW, f"wide_{tag}.png"))


def sun_info():
    sun = bpy.data.objects["sun"]
    d = sun.matrix_world.to_3x3() @ Vector((0, 0, -1))
    return [d.x, d.z, -d.y]          # game coords (x, y, z): direction the light travels


# ---------------------------------------------------------------- main
def main():
    lp.reset_scene()
    hq.cycles(samples=SAMPLES)
    scene = bpy.context.scene
    scene.cycles.volume_bounces = 1
    scene.cycles.volume_step_rate = 4.0
    scene.render.image_settings.compression = 15
    M = W["materials"]()
    t0 = time.time()
    furn = build_furniture(M)
    dome = build_structure(M)
    open_dome(dome)
    keep = [(-2.7, -10.3, 26.0)] + [(x, z, 8.0) for x, _, z in furn["lamps"]]
    build_world(M, keep)
    W["light"]()
    road(show=(MODE == "layout"))
    day = day_snapshot()
    fog("#dcecf2", 0.3)
    extras = night_extras(M, furn, dome)
    for o in extras:
        o.hide_render = True
    log(f"built in {time.time() - t0:.0f}s; sun dir (game)", [round(v, 4) for v in sun_info()])
    blanket = next((o for o in bpy.data.objects if o.name.startswith("blanket")), None)
    if blanket:
        dg = bpy.context.evaluated_depsgraph_get()
        ev = blanket.evaluated_get(dg)
        mw = ev.matrix_world
        tops = [(mw @ v.co).z for v in ev.data.vertices]
        log("blanket top y", round(max(tops), 2), "(road bottom is -0.35)")

    night_tiles = L.tiles_for(PTS, *L.NIGHT_BEATS)
    day_tiles = L.tiles_for(PTS, *L.DAY_BEATS)
    if MODE == "layout":
        # Low-res overview of the whole slice with the road visible, plus a test tile.
        scene.cycles.samples = 24
        size = 1100
        wd = L.WIDE
        camera(30.0, 50.0, size, int(size * 1.2), size / 170.0)
        render_to(os.path.join(RAW, "layout_day.png"))
        set_night(True, extras, day)
        render_to(os.path.join(RAW, "layout_night.png"))
        scene.cycles.samples = SAMPLES
        sz = L.TILE_PX + 2 * L.MARGIN_PX
        i, j = night_tiles[len(night_tiles) // 3]
        camera(*L.tile_center(i, j), sz, sz, L.PPM)
        render_to(os.path.join(RAW, "layout_tile_night.png"))
        log("tiles: night", len(night_tiles), "day", len(day_tiles), "wide", wd)
        return

    with open(os.path.join(RAW, "bake_info.txt"), "w") as f:
        f.write(repr({"sun": sun_info(), "night": night_tiles, "day": day_tiles}))
    if "height" in PASSES:
        height_pass(sorted(set(night_tiles) | set(day_tiles)), ("dome_glass", "glow_stars", "slice_road"))
    if "day" in PASSES or "wide" in PASSES:
        set_night(False, extras, day)
        if "day" in PASSES:
            tile_pass("day", day_tiles)
        if "wide" in PASSES:
            scene.cycles.samples = max(32, SAMPLES // 2)
            wide_pass("day")
            scene.cycles.samples = SAMPLES
    if "night" in PASSES or "wide" in PASSES:
        set_night(True, extras, day)
        if "night" in PASSES:
            tile_pass("night", night_tiles)
        if "wide" in PASSES:
            scene.cycles.samples = max(32, SAMPLES // 2)
            wide_pass("night")
    log("done in", f"{time.time() - t0:.0f}s")


main()
