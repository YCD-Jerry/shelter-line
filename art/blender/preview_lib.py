"""Shared pieces for the per-scene preview renders (v0 game camera, placeholder road and line).

Game coords: Y up, A = +X, B = +Z. Road top at y = 0, slab 0.35 m thick; line occupies y 0..1.
The look stands in for the game's Three.js shading: Lambert-lit flat colour, linear depth fog,
a screen-top haze into a sky gradient, and an optional "near clip" that hides geometry between
the camera and the line head (the game will do the same for room-scale sets like the dome).
"""
import math
import os

import bmesh
import bpy
from mathutils import Vector

import lowpoly as lp

PITCH = math.radians(40)
CAM_DIST = 80.0
ROAD_W = 2.0
ROAD_H = 0.35
H = math.sqrt(0.5)
HDIR = (H, H)        # view heading on the ground (game x, z)
RIGHT = (-H, H)      # screen right on the ground (game x, z)


def g2b(x, y, z):
    return Vector((x, -z, y))


def at(along, lat, ox=0.0, oz=0.0):
    """Ground point from (along the view heading, lateral to the right), in game (x, z)."""
    return (ox + HDIR[0] * along + RIGHT[0] * lat, oz + HDIR[1] * along + RIGHT[1] * lat)


def path_points(segments, start=(0.0, 0.0)):
    pts = [start]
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


def _box(bm, x0, x1, y0, y1, z0, z1):
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res["verts"]:
        v.co = g2b(x0 if v.co.x < 0 else x1, y0 if v.co.z < 0 else y1, z0 if v.co.y < 0 else z1)


def build_road_and_line(pts, head_at, road_mat, line_mat, road_from=0.0):
    bm = bmesh.new()
    h = ROAD_W / 2
    walked = 0.0
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if walked + L > road_from:
            x0, x1 = sorted((a[0], b[0]))
            z0, z1 = sorted((a[1], b[1]))
            _box(bm, x0 - h, x1 + h, -ROAD_H, 0.0, z0 - h, z1 + h)
        walked += L
    road = lp.new_object("placeholder_road", bm, [road_mat])
    bm = bmesh.new()
    walked = 0.0
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if walked >= head_at:
            break
        end = b if walked + L <= head_at else point_at(pts, head_at)
        x0, x1 = sorted((a[0], end[0]))
        z0, z1 = sorted((a[1], end[1]))
        _box(bm, x0 - 0.5, x1 + 0.5, 0.0, 1.0, z0 - 0.5, z1 + 0.5)
        walked += L
    line = lp.new_object("placeholder_line", bm, [line_mat])
    return road, line


def import_glb(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(lp.MODELS_DIR, name + ".glb"))
    src = [o for o in bpy.data.objects if o not in before and o.type == "MESH"][0]
    src.hide_render = True
    src.hide_viewport = True
    return src


def place(src, gx, gz, y=0.0, scale=1.0, rot=0.0, tilt=0.0):
    o = bpy.data.objects.new(src.name + "_inst", src.data)
    bpy.context.scene.collection.objects.link(o)
    o.location = g2b(gx, y, gz)
    o.rotation_euler = (tilt, 0, rot)
    o.scale = (scale, scale, scale)
    return o


def look_material(mat, look, near, far, glow=1.0, clip_depth=None):
    """Lit flat colour -> fog -> emission. glow > 1 marks self-lit parts (screens, bulbs)."""
    albedo = None
    if mat.use_nodes:
        p = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if p is not None:
            albedo = tuple(p.inputs["Base Color"].default_value)
    if albedo is None:
        albedo = tuple(mat.diffuse_color)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    N, L = nt.nodes.new, nt.links.new
    out = N("ShaderNodeOutputMaterial")
    if glow > 1.0:
        lit = N("ShaderNodeRGB")
        lit.outputs[0].default_value = tuple(min(1.0, c * glow) for c in albedo[:3]) + (1.0,)
        lit_out = lit.outputs[0]
    else:
        diff = N("ShaderNodeBsdfDiffuse")
        diff.inputs["Color"].default_value = albedo
        s2r = N("ShaderNodeShaderToRGB")
        L(diff.outputs[0], s2r.inputs[0])
        lit_out = s2r.outputs["Color"]
    cam = N("ShaderNodeCameraData")
    fog_d = N("ShaderNodeMapRange")
    fog_d.interpolation_type = "SMOOTHSTEP"
    fog_d.inputs["From Min"].default_value = near
    fog_d.inputs["From Max"].default_value = far
    L(cam.outputs["View Z Depth"], fog_d.inputs["Value"])
    tc = N("ShaderNodeTexCoord")
    sep = N("ShaderNodeSeparateXYZ")
    L(tc.outputs["Window"], sep.inputs[0])
    haze = N("ShaderNodeMapRange")
    haze.interpolation_type = "SMOOTHSTEP"
    haze.inputs["From Min"].default_value = look.get("haze_from", 0.66)
    haze.inputs["From Max"].default_value = 1.02
    haze.inputs["To Max"].default_value = look.get("haze_max", 0.75)
    L(sep.outputs["Y"], haze.inputs["Value"])
    skyk = N("ShaderNodeMapRange")
    skyk.interpolation_type = "SMOOTHSTEP"
    skyk.inputs["From Min"].default_value = 0.78
    skyk.inputs["From Max"].default_value = 1.05
    L(sep.outputs["Y"], skyk.inputs["Value"])
    fogk = N("ShaderNodeMath")
    fogk.operation = "MAXIMUM"
    L(fog_d.outputs[0], fogk.inputs[0])
    L(haze.outputs[0], fogk.inputs[1])
    if glow > 1.0:
        half = N("ShaderNodeMath")
        half.operation = "MULTIPLY"
        half.inputs[1].default_value = 0.4
        L(fogk.outputs[0], half.inputs[0])
        fogk = half
    fog_col = N("ShaderNodeMix")
    fog_col.data_type = "RGBA"
    fog_col.inputs["A"].default_value = lp.hex_rgba(look["fog_low"])
    fog_col.inputs["B"].default_value = lp.hex_rgba(look["sky_top"])
    L(skyk.outputs[0], fog_col.inputs["Factor"])
    mix = N("ShaderNodeMix")
    mix.data_type = "RGBA"
    L(fogk.outputs[0], mix.inputs["Factor"])
    L(lit_out, mix.inputs["A"])
    L(fog_col.outputs["Result"], mix.inputs["B"])
    em = N("ShaderNodeEmission")
    L(mix.outputs["Result"], em.inputs["Color"])
    if clip_depth is None:
        L(em.outputs[0], out.inputs["Surface"])
        return
    # Hide the part of a room-scale set that lies on the camera side of the line head:
    # clip_depth = (point, horizontal heading) in Blender coords; behind the plane -> transparent.
    p0, nrm = clip_depth
    geo = N("ShaderNodeNewGeometry")
    sub = N("ShaderNodeVectorMath")
    sub.operation = "SUBTRACT"
    sub.inputs[1].default_value = p0
    L(geo.outputs["Position"], sub.inputs[0])
    dot = N("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    dot.inputs[1].default_value = nrm
    L(sub.outputs[0], dot.inputs[0])
    clip = N("ShaderNodeMath")
    clip.operation = "LESS_THAN"
    clip.inputs[1].default_value = 0.0
    L(dot.outputs["Value"], clip.inputs[0])
    tr = N("ShaderNodeBsdfTransparent")
    ms = N("ShaderNodeMixShader")
    L(clip.outputs[0], ms.inputs[0])
    L(em.outputs[0], ms.inputs[1])
    L(tr.outputs[0], ms.inputs[2])
    L(ms.outputs[0], out.inputs["Surface"])
    for attr, val in (("surface_render_method", "DITHERED"), ("blend_method", "HASHED")):
        try:
            setattr(mat, attr, val)
        except (AttributeError, TypeError):
            pass


def setup_world(look):
    scene = bpy.context.scene
    world = bpy.data.worlds.new("preview_world")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lp.hex_rgba(look["ambient"])
    bg.inputs["Strength"].default_value = look["ambient_strength"]
    # What the camera sees where there is no geometry.
    lp_node = nt.nodes.new("ShaderNodeLightPath")
    cam_bg = nt.nodes.new("ShaderNodeBackground")
    cam_bg.inputs["Color"].default_value = lp.hex_rgba(look["backdrop"])
    ms = nt.nodes.new("ShaderNodeMixShader")
    outn = next(n for n in nt.nodes if n.type == "OUTPUT_WORLD")
    nt.links.new(lp_node.outputs["Is Camera Ray"], ms.inputs[0])
    nt.links.new(bg.outputs[0], ms.inputs[1])
    nt.links.new(cam_bg.outputs[0], ms.inputs[2])
    nt.links.new(ms.outputs[0], outn.inputs["Surface"])
    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = look["sun_strength"]
    sun_data.color = lp.hex_rgba(look.get("sun_color", "#ffffff"))[:3]
    sun_data.angle = math.radians(3)
    sun = bpy.data.objects.new("sun", sun_data)
    scene.collection.objects.link(sun)
    d = g2b(0.55, -1.0, 0.25).normalized()
    sun.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def setup_camera(target, ortho_scale):
    scene = bpy.context.scene
    if scene.camera:
        bpy.data.objects.remove(scene.camera)
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 1.0
    cam_data.clip_end = 600.0
    cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam)
    fwd = g2b(math.cos(PITCH) * H, -math.sin(PITCH), math.cos(PITCH) * H)
    cam.location = target - fwd * CAM_DIST
    cam.rotation_euler = fwd.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    return cam


def render_settings(samples=96):
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except TypeError as e:
        print("engine:", e)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    try:
        scene.eevee.taa_render_samples = samples
    except AttributeError:
        pass
    scene.render.image_settings.file_format = "PNG"


def render(path, w, h, target, ortho_scale):
    scene = bpy.context.scene
    setup_camera(target, ortho_scale)
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("PREVIEW", path)
