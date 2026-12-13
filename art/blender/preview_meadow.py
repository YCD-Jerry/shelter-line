"""Preview of the meadow kit with the v0 game camera.

Run after meadow_kit.py:  blender -b -P art/blender/preview_meadow.py
Imports the exported .glb files (so the preview checks the real assets), lays a
placeholder staircase road and a 1 x 1 m line, and renders
art/previews/meadow_portrait.png (1080x1920) and meadow_landscape.png (1920x1080).

The look here is a stand-in for what the game will do in Three.js:
lit flat colour (Lambert + sun + soft ambient), then linear depth fog plus a
screen-top haze that fades into a sky gradient.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import lowpoly as lp  # noqa: E402

LOOK = {
    "pal_grass_light": "#b4dd8f",
    "pal_road": "#fff7ea",
    "pal_line": "#ff86ad",
    "fog_low": "#e6f3f4",     # pale haze near the horizon
    "sky_top": "#9cc8f2",     # soft blue at the very top of the frame
    "ambient": "#c9dcef",
}
SUN_STRENGTH = 2.2
AMBIENT_STRENGTH = 0.55
PITCH = math.radians(40)
CAM_DIST = 80.0

ROAD_W = 2.0
ROAD_H = 0.35          # road slab thickness: top at y = 0, bottom at -0.35
GROUND_Y = -0.35       # meadow ground: the road lies on it
SEGMENTS = [10.8, 3.6, 5.4, 7.2, 3.6, 3.6, 7.2, 5.4, 3.6, 9.0, 5.4, 3.6, 7.2, 3.6, 5.4, 7.2, 3.6, 5.4]
HEAD_AT = 40.0   # metres travelled by the line head (camera target)


def g2b(x, y, z):
    """Game coords (Y up, +Z = direction B) -> Blender coords."""
    return Vector((x, -z, y))


def path_points():
    pts = [(0.0, 0.0)]
    for i, L in enumerate(SEGMENTS):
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


def box(bm, x0, x1, y0, y1, z0, z1):
    """Axis-aligned box given in game coords."""
    bmesh_res = bmesh.ops.create_cube(bm, size=1.0)
    for v in bmesh_res["verts"]:
        gx = x0 if v.co.x < 0 else x1
        gy = y0 if v.co.z < 0 else y1
        gz = z0 if v.co.y < 0 else z1
        v.co = g2b(gx, gy, gz)


def build_road_and_line(pts, road_mat, line_mat):
    bm = bmesh.new()
    h = ROAD_W / 2
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        box(bm, x0 - h, x1 + h, -ROAD_H, 0.0, z0 - h, z1 + h)
    road = lp.new_object("placeholder_road", bm, [road_mat])
    bm = bmesh.new()
    walked = 0.0
    for a, b in zip(pts, pts[1:]):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        if walked >= HEAD_AT:
            break
        end = b if walked + L <= HEAD_AT else point_at(pts, HEAD_AT)
        x0, x1 = sorted((a[0], end[0]))
        z0, z1 = sorted((a[1], end[1]))
        box(bm, x0 - 0.5, x1 + 0.5, 0.0, 1.0, z0 - 0.5, z1 + 0.5)
        walked += L
    line = lp.new_object("placeholder_line", bm, [line_mat])
    return road, line


def dist_to_path(pts, x, z):
    best = 1e9
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        dx = max(x0 - x, 0, x - x1)
        dz = max(z0 - z, 0, z - z1)
        best = min(best, math.hypot(dx, dz))
    return best


def import_glb(name):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(lp.MODELS_DIR, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in before and o.type == "MESH"]
    src = new[0]
    src.hide_render = True
    src.hide_viewport = True
    return src


def place(src, gx, gz, scale=1.0, rot=0.0):
    o = bpy.data.objects.new(src.name + "_inst", src.data)
    bpy.context.scene.collection.objects.link(o)
    o.location = g2b(gx, GROUND_Y, gz)
    o.rotation_euler = (0, 0, rot)
    o.scale = (scale, scale, scale)
    return o


def toon_fog_material(mat, near, far):
    """Lambert-lit flat colour -> depth fog + screen-top haze -> emission."""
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
    N = nt.nodes.new
    L = nt.links.new
    out = N("ShaderNodeOutputMaterial")
    diff = N("ShaderNodeBsdfDiffuse")
    diff.inputs["Color"].default_value = albedo
    s2r = N("ShaderNodeShaderToRGB")
    L(diff.outputs[0], s2r.inputs[0])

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
    haze.inputs["From Min"].default_value = 0.66
    haze.inputs["From Max"].default_value = 1.02
    haze.inputs["To Max"].default_value = 0.75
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

    fog_col = N("ShaderNodeMix")
    fog_col.data_type = "RGBA"
    fog_col.inputs["A"].default_value = lp.hex_rgba(LOOK["fog_low"])
    fog_col.inputs["B"].default_value = lp.hex_rgba(LOOK["sky_top"])
    L(skyk.outputs[0], fog_col.inputs["Factor"])

    mix = N("ShaderNodeMix")
    mix.data_type = "RGBA"
    L(fogk.outputs[0], mix.inputs["Factor"])
    L(s2r.outputs["Color"], mix.inputs["A"])
    L(fog_col.outputs["Result"], mix.inputs["B"])

    em = N("ShaderNodeEmission")
    L(mix.outputs["Result"], em.inputs["Color"])
    L(em.outputs[0], out.inputs["Surface"])


def setup_world_and_light():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("meadow_world")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = lp.hex_rgba(LOOK["ambient"])
    bg.inputs["Strength"].default_value = AMBIENT_STRENGTH

    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = SUN_STRENGTH
    sun_data.angle = math.radians(3)
    sun = bpy.data.objects.new("sun", sun_data)
    scene.collection.objects.link(sun)
    # Light travels toward +X a lot, toward +Z a little, and down:
    # top faces brightest, the -X face mid, the -Z face darker.
    d = g2b(0.55, -1.0, 0.25).normalized()
    sun.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def setup_camera(target, ortho_scale):
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new("cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = ortho_scale
    cam_data.clip_start = 1.0
    cam_data.clip_end = 400.0
    cam = bpy.data.objects.new("cam", cam_data)
    scene.collection.objects.link(cam)
    h = math.sqrt(0.5)
    fwd = g2b(math.cos(PITCH) * h, -math.sin(PITCH), math.cos(PITCH) * h)
    cam.location = target - fwd * CAM_DIST
    cam.rotation_euler = fwd.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam
    return cam


def render_settings():
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE"
    except TypeError as e:
        print("engine:", e)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.render.film_transparent = False
    try:
        scene.eevee.taa_render_samples = 96
    except AttributeError:
        pass
    scene.render.image_settings.file_format = "PNG"


def main():
    lp.reset_scene()
    render_settings()

    pts = path_points()
    hx, hz = point_at(pts, HEAD_AT)
    target = g2b(hx, 0.5, hz)
    hdir = (math.sqrt(0.5), math.sqrt(0.5))       # along the view heading (game x, z)
    right = (-math.sqrt(0.5), math.sqrt(0.5))     # screen right (game x, z)

    def at(along, lat):
        return (hx + hdir[0] * along + right[0] * lat, hz + hdir[1] * along + right[1] * lat)

    road_mat = lp.palette_material("pal_road", LOOK["pal_road"])
    line_mat = lp.palette_material("pal_line", LOOK["pal_line"])
    ground_mat = lp.palette_material("pal_grass_light", LOOK["pal_grass_light"])
    build_road_and_line(pts, road_mat, line_mat)

    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=300)
    ground = lp.new_object("ground", bm, [ground_mat])
    ground.location = g2b(hx, GROUND_Y, hz)

    tree = import_glb("meadow_bigtree")
    grass = import_glb("meadow_grass")
    pillar = import_glb("meadow_pillar")

    # Set pieces. The road here spans lateral -2..+7.6, and a tall thing hides the
    # ground up-screen of it (about 1.2 m of road per metre of height), so tall pieces
    # sit left of the road (shadows also fall up-left, away from it) or far right.
    # Keep what makes each piece readable (pillar top, tree crown) inside both frames.
    place(pillar, *at(-13.0, -7.5), rot=0.2)                 # hero pillar, base to mossy top in frame
    place(tree, *at(-21.0, 12.0), rot=0.4)                   # near tree, bottom right
    place(tree, *at(-4.0, -17.0), scale=1.3, rot=2.0)        # big tree, crown inside the landscape frame

    rng = random.Random(5)
    n = 0
    while n < 140:
        along, lat = rng.uniform(-30, 45), rng.uniform(-22, 22)
        x, z = at(along, lat)
        if dist_to_path(pts, x, z) < ROAD_W / 2 + 1.0:
            continue
        place(grass, x, z, scale=rng.uniform(0.8, 1.5), rot=rng.uniform(0, 6.28))
        n += 1

    near = CAM_DIST + 6.0
    far = CAM_DIST + 34.0
    for m in bpy.data.materials:
        toon_fog_material(m, near, far)
    setup_world_and_light()

    os.makedirs(lp.PREVIEWS_DIR, exist_ok=True)
    scene = bpy.context.scene
    for name, (w, hgt, scale) in {"meadow_portrait": (1080, 1920, 34.0),
                                  "meadow_landscape": (1920, 1080, 36.0)}.items():
        if scene.camera:
            bpy.data.objects.remove(scene.camera)
        setup_camera(target, scale)
        scene.render.resolution_x = w
        scene.render.resolution_y = hgt
        scene.render.resolution_percentage = 100
        scene.render.filepath = os.path.join(lp.PREVIEWS_DIR, name + ".png")
        bpy.ops.render.render(write_still=True)
        print("PREVIEW", scene.render.filepath)


main()
