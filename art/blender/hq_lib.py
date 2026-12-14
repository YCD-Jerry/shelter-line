"""High-quality look helpers (Cycles): soft PBR materials, bevelled shapes, cloth, camera, render.

Shared by the per-scene "hq" builders. Game coords: Y up, A = +X, B = +Z; Blender is Z up.
The game will show the same lighting by baking it (Cycles lightmaps) into the exported models.
"""
import math
import os

import bmesh
import bpy
from mathutils import Vector

import lowpoly as lp

H = math.sqrt(0.5)
PITCH = math.radians(40)
CAM_DIST = 120.0


def g2b(x, y, z):
    return Vector((x, -z, y))


def at(along, lat):
    return (H * along - H * lat, H * along + H * lat)


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def pbr(name, color, rough=0.6, metal=0.0, sheen=0.0, coat=0.0, emit=None, emit_strength=0.0,
        transmission=0.0, ior=1.45, alpha=1.0, spec=0.5):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = lp.hex_rgba(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    for key, val in (("Sheen Weight", sheen), ("Coat Weight", coat), ("Transmission Weight", transmission),
                     ("IOR", ior), ("Alpha", alpha), ("Specular IOR Level", spec)):
        if key in b.inputs:
            b.inputs[key].default_value = val
    if sheen and "Sheen Tint" in b.inputs:
        b.inputs["Sheen Tint"].default_value = (1, 1, 1, 1)
    if emit:
        b.inputs["Emission Color"].default_value = lp.hex_rgba(emit)
        b.inputs["Emission Strength"].default_value = emit_strength
    m.diffuse_color = lp.hex_rgba(color)
    return m


def varied(name, color_a, color_b, rough=0.5, attr="plank"):
    """Principled material whose colour varies per piece via a float attribute in [0, 1]."""
    m = pbr(name, color_a, rough)
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    at_node = nt.nodes.new("ShaderNodeAttribute")
    at_node.attribute_name = attr
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = lp.hex_rgba(color_a)
    mix.inputs["B"].default_value = lp.hex_rgba(color_b)
    nt.links.new(at_node.outputs["Fac"], mix.inputs["Factor"])
    nt.links.new(mix.outputs["Result"], b.inputs["Base Color"])
    return m


def mesh_obj(name, bm, mats, smooth=False):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    for p in me.polygons:
        p.use_smooth = smooth
    return link(bpy.data.objects.new(name, me))


def bevel(obj, width, segments=3, angle=True):
    mod = obj.modifiers.new("bevel", "BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE" if angle else "NONE"
    mod.harden_normals = False
    return mod


def subsurf(obj, levels=2):
    mod = obj.modifiers.new("subsurf", "SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    return mod


def smooth_shade(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def rounded_box(name, size, center, radius, mat, segments=4):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
    o = mesh_obj(name, bm, [mat])
    o.location = center
    bevel(o, radius, segments, angle=False)
    smooth_shade(o)
    return o


def tube_curve(name, pts, radius, mat, closed=False, res=6):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.resolution_u = res
    sp = cu.splines.new("POLY" if len(pts) < 3 else "NURBS")
    sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts):
        p.co = (q[0], q[1], q[2], 1.0)
    if sp.type == "NURBS":
        sp.use_endpoint_u = True
        sp.order_u = 3
    sp.use_cyclic_u = closed
    o = link(bpy.data.objects.new(name, cu))
    cu.materials.append(mat)
    return o


def run_cloth(objs, frames):
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = frames
    for o in objs:
        for md in o.modifiers:
            if md.type == "CLOTH":
                md.point_cache.frame_start = 1
                md.point_cache.frame_end = frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for md in list(o.modifiers):
            if md.type == "CLOTH":
                dg = bpy.context.evaluated_depsgraph_get()
                ev = o.evaluated_get(dg)
                me = bpy.data.meshes.new_from_object(ev)
                o.modifiers.clear()
                old = o.data
                o.data = me
                bpy.data.meshes.remove(old)
                break


def camera(target, ortho_scale, w, h):
    scene = bpy.context.scene
    if scene.camera:
        bpy.data.objects.remove(scene.camera)
    cd = bpy.data.cameras.new("cam")
    cd.type = "ORTHO"
    cd.ortho_scale = ortho_scale
    cd.clip_start = 1.0
    cd.clip_end = 1000.0
    cam = link(bpy.data.objects.new("cam", cd))
    fwd = g2b(math.cos(PITCH) * H, -math.sin(PITCH), math.cos(PITCH) * H)
    cam.location = target - fwd * CAM_DIST
    cam.rotation_euler = fwd.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.resolution_percentage = int(os.environ.get("HQ_PCT", "100"))
    return cam


def cycles(samples=160):
    scene = bpy.context.scene
    samples = int(os.environ.get("HQ_SAMPLES", samples))
    scene.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    try:
        prefs.compute_device_type = "HIP"
        prefs.get_devices()
        for d in prefs.devices:
            d.use = True
        scene.cycles.device = "GPU"
    except Exception as e:  # noqa: BLE001
        print("GPU unavailable, using CPU:", e)
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.02
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 4
    scene.cycles.glossy_bounces = 4
    scene.cycles.transmission_bounces = 8
    scene.cycles.caustics_reflective = False
    scene.cycles.caustics_refractive = False
    scene.cycles.blur_glossy = 1.0
    scene.view_settings.view_transform = "AgX"
    try:
        scene.view_settings.look = os.environ.get("HQ_LOOK", "AgX - Base Contrast")
    except TypeError:
        pass
    scene.view_settings.exposure = float(os.environ.get("HQ_EXPOSURE", "0.2"))
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False


def finish(path, vignette=0.22, warm=(1.0, 0.985, 0.965)):
    """Gentle vignette and warm grade on the saved PNG (numpy, no extra libraries)."""
    import numpy as np
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
    yy, xx = np.mgrid[0:h, 0:w]
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2) / math.sqrt(2)
    k = 1.0 - vignette * np.clip(r - 0.25, 0, 1) ** 1.6
    px[..., 0] *= k * warm[0]
    px[..., 1] *= k * warm[1]
    px[..., 2] *= k * warm[2]
    img.pixels[:] = np.clip(px, 0, 1).ravel()
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def _box_blur(a, r, axis):
    import numpy as np
    if r < 1:
        return a
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    p = np.pad(a, pad, mode="edge")
    c = np.cumsum(p, axis=axis)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return (hi - lo) / (2 * r + 1)


def _blur(a, r):
    for _ in range(3):
        a = _box_blur(a, r, 0)
        a = _box_blur(a, r, 1)
    return a


def dreamy(path, look):
    """Film-like grade in display space (the game repeats it as post effects):
    bloom from bright areas, an aqua haze toward the top, soft diagonal light shafts,
    lifted cool shadows and a very light vignette."""
    import numpy as np
    img = bpy.data.images.load(path)
    w, h = img.size
    px = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)[..., :3]
    # Blender rows go bottom -> top; flip so row 0 is the top of the frame.
    px = px[::-1].copy()
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    v = yy / (h - 1)          # 0 top .. 1 bottom
    u = xx / (w - 1)
    s = max(w, h) / 1920.0
    # Bloom.
    lum = px.mean(axis=2, keepdims=True)
    bright = np.clip(px - look.get("bloom_threshold", 0.78), 0, None) * 1.8
    bloom = sum(_blur(bright, max(1, int(r * s))) * wt for r, wt in ((6, 0.5), (22, 0.35), (60, 0.3)))
    tint = np.array(look.get("bloom_tint", (1.0, 0.92, 0.96)), dtype=np.float32)
    px = px + bloom * tint * look.get("bloom", 0.7)
    # Light shafts: soft diagonal bands from the upper left.
    ang = math.radians(look.get("shaft_angle", 62))
    d = (xx * math.cos(ang) + yy * math.sin(ang)) / (max(w, h))
    bands = np.zeros_like(d)
    for c0, wd, k in look.get("shafts", ()):
        bands += k * np.exp(-((d - c0) / wd) ** 2)
    bands *= np.clip(1.15 - v, 0, 1)
    px = px + bands[..., None] * np.array((1.0, 0.98, 0.95), dtype=np.float32)
    # Aqua haze toward the top of the frame.
    haze_c = np.array(lp.hex_rgba(look.get("haze", "#e4f5fb"))[:3], dtype=np.float32) ** (1 / 2.2)
    t = np.clip((look.get("haze_from", 0.55) - v) / look.get("haze_from", 0.55), 0, 1) ** 1.6 * look.get("haze_max", 0.0)
    px = px * (1 - t[..., None]) + haze_c * t[..., None]
    # Lift and cool the shadows.
    lum = px.mean(axis=2, keepdims=True)
    shadow = np.clip(1 - lum / 0.6, 0, 1)
    cool = np.array(look.get("shadow_tint", (0.86, 0.9, 1.0)), dtype=np.float32)
    px = px * (1 - 0.35 * shadow) + px * cool * 0.35 * shadow
    lift = look.get("lift", 0.0)
    px = px * (1 - lift) + lift
    # Film grade (2026-12-14): exposure gain, contrast around a pivot, split toning.
    px = px * look.get("gain", 1.0)
    piv = look.get("pivot", 0.42)
    px = np.clip((px - piv) * look.get("contrast", 1.0) + piv, 0, None)
    lum = (px * np.array((0.2126, 0.7152, 0.0722), dtype=np.float32)).sum(axis=2, keepdims=True)
    if "shadow_col" in look:
        sc_ = np.array(lp.hex_rgba(look["shadow_col"])[:3], dtype=np.float32) ** (1 / 2.2)
        k = np.clip(1 - lum / 0.45, 0, 1) * look.get("split", 0.3)
        px = px * (1 - k) + sc_ * lum / max(float(sc_.mean()), 1e-3) * k
    if "high_col" in look:
        hc_ = np.array(lp.hex_rgba(look["high_col"])[:3], dtype=np.float32) ** (1 / 2.2)
        k = np.clip((lum - 0.55) / 0.45, 0, 1) * look.get("split_hi", 0.25)
        px = px * (1 - k) + hc_ * k
    # Saturation.
    lum = (px * np.array((0.2126, 0.7152, 0.0722), dtype=np.float32)).sum(axis=2, keepdims=True)
    px = lum + (px - lum) * look.get("saturation", 1.0)
    # Very light vignette.
    r = np.sqrt(((u - 0.5) * 2) ** 2 + ((v - 0.5) * 2) ** 2) / math.sqrt(2)
    px *= (1 - look.get("vignette", 0.08) * np.clip(r - 0.3, 0, 1) ** 1.5)[..., None]
    px = np.clip(px, 0, 1)[::-1]
    out = np.ones((h, w, 4), dtype=np.float32)
    out[..., :3] = px
    img.pixels[:] = out.ravel()
    img.filepath_raw = path
    img.file_format = "PNG"
    img.save()
    bpy.data.images.remove(img)


def render(path, target, ortho_scale, w, h, look=None):
    camera(target, ortho_scale, w, h)
    scene = bpy.context.scene
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    # Keep the ungraded render so the grade can be tuned without re-rendering (regrade.py).
    raw_dir = os.path.join(os.environ.get("HQ_BLEND_DIR", os.path.dirname(path)), "raw")
    os.makedirs(raw_dir, exist_ok=True)
    import shutil
    shutil.copyfile(path, os.path.join(raw_dir, os.path.basename(path)))
    if look is None:
        finish(path)
    else:
        dreamy(path, look)
    print("RENDERED", path)


def os_path(*p):
    return os.path.join(*p)
