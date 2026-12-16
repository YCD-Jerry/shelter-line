"""Shared preview for the intro-bedroom props: 40-degree game-like camera, morning light,
a 1 m pink line block for scale. Used by room_*.py."""
import math

import bmesh
import bpy
from mathutils import Vector

import lowpoly as lp


def _box(bm, x0, x1, y0, y1, z0, z1):
    res = bmesh.ops.create_cube(bm, size=1.0)
    for v in res["verts"]:
        v.co = Vector((x0 if v.co.x < 0 else x1, y0 if v.co.y < 0 else y1, z0 if v.co.z < 0 else z1))


def render(path, target=(2, -2, 4), dist=46, line_at=(10, -11), samples=48):
    scn = bpy.context.scene
    floor = bmesh.new()
    _box(floor, -60, 60, -60, 60, -0.2, 0.0)
    lp.new_object("floor", floor, [lp.palette_material("pal_floor_prev", "#d8c3a8")])
    line = bmesh.new()
    lx, ly = line_at
    _box(line, lx - 0.5, lx + 0.5, ly - 5, ly + 5, 0, 1)
    lp.new_object("line", line, [lp.palette_material("pal_line", "#ff6fae")])
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scn.collection.objects.link(cam)
    cam.data.lens = 40
    t = Vector(target)
    cam.location = t + Vector((0.55, -1.0, 1.05)).normalized() * dist
    cam.rotation_euler = (t - cam.location).to_track_quat("-Z", "Y").to_euler()
    scn.camera = cam
    sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
    scn.collection.objects.link(sun)
    sun.data.energy = 4.5
    sun.data.angle = math.radians(12)
    sun.rotation_euler = (math.radians(48), 0, math.radians(-35))
    scn.world = bpy.data.worlds.new("w")
    scn.world.use_nodes = True
    bg = scn.world.node_tree.nodes["Background"]
    bg.inputs[0].default_value = lp.hex_rgba("#dcecf2")
    bg.inputs[1].default_value = 0.55
    scn.render.engine = "CYCLES"
    scn.cycles.samples = samples
    scn.cycles.use_denoising = True
    scn.render.resolution_x, scn.render.resolution_y = 1280, 720
    scn.view_settings.view_transform = "AgX"
    scn.render.filepath = path
    bpy.ops.render.render(write_still=True)
