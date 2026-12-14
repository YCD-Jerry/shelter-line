"""Bamboo fly-through sample (verse 2): a perspective camera that weaves through the grove behind the line.

Film reference (2:48-2:51): dark green grove standing in shallow water, sun breaking through the
canopy in shafts, dappled light on dark water, white flowers. Jerry asked for a camera that moves
among the stalks, with stalks passing in front of the lens.

The line grows along the road (3 m/s, the game speed); the camera follows a smoothed track behind
the head at about 3 m, looking ahead, so the zigzag stays near the centre while near stalks slide
across the frame.

blender -b -P hq_bamboo_fly.py
  env: FLY_OUT (frame folder), FLY_FRAMES ("1,90,180" for key frames; empty = all),
       FLY_SECONDS (default 8), FLY_FPS (24), HQ_SAMPLES, HQ_PCT, FLY_W/FLY_H (1280x720)
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402

import hq_bamboo as hb  # noqa: E402
import hq_lib as hq  # noqa: E402
import hq_scene as sc  # noqa: E402
import lowpoly as lp  # noqa: E402
from hq_lib import g2b  # noqa: E402

H = math.sqrt(0.5)
SPEED = 3.0            # m/s along the road
S0 = 9.0               # path distance of the head at frame 1
CAM_BACK = 13.0        # along-distance of the camera behind the head
CAM_UP = 5.6           # camera height above the water
LOOK_AHEAD = 7.0
SECONDS = float(os.environ.get("FLY_SECONDS", "8"))
FPS = int(os.environ.get("FLY_FPS", "24"))

LOOK = {
    "bloom": 0.6, "bloom_threshold": 0.7, "bloom_tint": (1.0, 0.98, 0.85),
    "contrast": 1.18, "pivot": 0.32, "saturation": 0.8, "gain": 1.0, "vignette": 0.28,
    "shadow_col": "#101a14", "split": 0.3,
}


def to_along_lat(x, z):
    return (H * (x + z), H * (z - x))


def smooth_lat(pts, s, win=5.0, n=21):
    vals = []
    for k in range(n):
        x, z = sc.point_at(pts, max(0.0, s - win + 2 * win * k / (n - 1)))
        vals.append(to_along_lat(x, z)[1])
    return sum(vals) / n


def growing_line(pts, line_m, s_from, s_to, f_from, f_to):
    """The line as one box per path segment, each scaled from 0 to full length while the head is on it."""
    walked = 0.0
    for i, (a, b) in enumerate(zip(pts, pts[1:])):
        L = abs(b[0] - a[0]) + abs(b[1] - a[1])
        s_a, s_b = walked, walked + L
        walked = s_b
        if s_b < 0.01 or s_a > s_to + 0.5:
            continue
        dx, dz = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        # Box from 0.5 m behind the segment start to 0.5 m past its end, origin at the back end.
        start = (a[0] - dx * 0.5, a[1] - dz * 0.5)
        full = L + 1.0
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for v in bm.verts:
            v.co = Vector(((v.co.x + 0.5), v.co.y, v.co.z + 0.5))      # x: 0..1 forward, y: -0.5..0.5, z: 0..1
        o = hq.mesh_obj(f"line_{i}", bm, [line_m])
        o.location = g2b(start[0], 0.0, start[1])
        ang = math.atan2(-dz, dx)       # g (x, z) -> blender (x, -z)
        o.rotation_euler = (0, 0, ang)

        def frame_of(s):
            return f_from + (s - s_from) / (s_to - s_from) * (f_to - f_from)

        if s_b <= s_from:
            o.scale = (full, 1, 1)
            continue
        if s_a >= s_from:
            f0 = max(1, math.floor(frame_of(s_a)))
            o.scale = (0.0001, 1, 1)
            o.keyframe_insert("scale", frame=f0)
            o.hide_render = True
            o.keyframe_insert("hide_render", frame=max(1, f0 - 1))
            o.hide_render = False
            o.keyframe_insert("hide_render", frame=f0)
        else:
            o.scale = ((s_from - s_a) + 0.5, 1, 1)
            o.keyframe_insert("scale", frame=1)
        e_s = min(s_b, s_to)
        o.scale = ((e_s - s_a) + (1.0 if e_s >= s_b else 0.5), 1, 1)
        o.keyframe_insert("scale", frame=math.ceil(frame_of(e_s)))
        if o.animation_data and o.animation_data.action:
            for fc in getattr(o.animation_data.action, "fcurves", []):
                for kp in fc.keyframe_points:
                    kp.interpolation = "LINEAR"


def main():
    lp.reset_scene()
    bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
    hq.cycles(samples=96)
    scene = bpy.context.scene
    scene.cycles.volume_bounces = 1
    scene.cycles.volume_step_rate = 3.0
    rng = random.Random(249)
    M = hb.mats()
    road_m, line_m = sc.road_mats()
    pts = sc.path_points()
    n_frames = int(SECONDS * FPS)
    s_end = S0 + SPEED * SECONDS
    # Road along the whole path (line built separately so it can grow).
    road = []
    for a, b in zip(pts, pts[1:]):
        x0, x1 = sorted((a[0], b[0]))
        z0, z1 = sorted((a[1], b[1]))
        road.append((x0 - 1.0, x1 + 1.0, z0 - 1.0, z1 + 1.0))
    sc.union_slab("road", road, -0.35, 0.0, road_m, 0.06)
    growing_line(pts, line_m, S0, s_end, 1, n_frames)

    # Shallow water over a dark bed, everywhere.
    hx, hz = sc.point_at(pts, S0 + 12)
    bpy.ops.mesh.primitive_plane_add(size=400, location=g2b(hx, hb.WATER_Y, hz))
    bpy.context.active_object.data.materials.append(M["water"])
    bpy.ops.mesh.primitive_plane_add(size=400, location=g2b(hx, hb.BED_Y, hz))
    bpy.context.active_object.data.materials.append(M["bed"])

    # Camera track: along-coordinate follows the head, lateral position is the smoothed lateral of the path.
    def cam_track(frame):
        s = S0 + SPEED * (frame - 1) / FPS
        x, z = sc.point_at(pts, s)
        al = to_along_lat(x, z)[0]
        la_c = smooth_lat(pts, s - 2.0, win=6.0) + 1.4 * math.sin(frame / FPS * 0.8)
        la_t = smooth_lat(pts, s + 3.0, win=4.0)
        cam = hq.at(al - CAM_BACK, la_c)
        tgt = hq.at(al + LOOK_AHEAD, la_t)
        return cam, tgt

    track = [cam_track(f)[0] for f in range(1, n_frames + 1, 4)]
    sight = []        # camera -> line head segments, kept clear so the head is never hidden
    for f in range(1, n_frames + 1, 3):
        c = cam_track(f)[0]
        sight.append((c, sc.point_at(pts, S0 + SPEED * (f - 1) / FPS)))

    def blocks_sight(gx, gz, r=1.5):
        for (ax, az), (bx, bz) in sight:
            vx, vz = bx - ax, bz - az
            L2 = vx * vx + vz * vz
            t = max(0.0, min(1.0, ((gx - ax) * vx + (gz - az) * vz) / L2))
            if math.hypot(gx - (ax + vx * t), gz - (az + vz * t)) < r:
                return True
        return False

    def near_track(gx, gz, r):
        return any(math.hypot(gx - cx, gz - cz) < r for cx, cz in track)

    # Bamboo grove: dense jittered grid around the route, gaps for the road and the camera.
    protos = [sc.proto(lambda h=h: hb.stalk(M, (0.0, 0.0), h, 0.34 * h / 20, (0.0, 0.0), rng)) for h in (16.0, 21.0, 26.0)]
    a_s, l_s = to_along_lat(*sc.point_at(pts, S0))
    a_e, _ = to_along_lat(*sc.point_at(pts, s_end))
    n = 0
    step = 2.3
    for ia in range(int((a_e - a_s + 60) / step)):
        for il in range(int(56 / step)):
            al = a_s - 18 + ia * step + rng.uniform(-0.9, 0.9)
            la = l_s - 28 + il * step + rng.uniform(-0.9, 0.9)
            gx, gz = hq.at(al, la)
            d = sc.dist_to_path(pts, gx, gz)
            if d < 1.7:
                continue
            if near_track(gx, gz, 1.1) or blocks_sight(gx, gz):
                continue
            # Thin out the far sides a little, keep it dense near the route.
            if d > 14 and rng.random() < 0.35:
                continue
            j = rng.randrange(3)
            s = rng.uniform(0.85, 1.15)
            e = sc.instance(protos[j], g2b(gx, 0.25, gz), s, rng.uniform(0, math.tau))
            e.rotation_euler = (rng.uniform(-0.05, 0.05), rng.uniform(-0.05, 0.05), rng.uniform(0, math.tau))
            n += 1
    for k in range(0, len(track), 3):
        cx, cz = track[k]
        al, la = to_along_lat(cx, cz)
        for side in (-1, 1):
            if rng.random() < 0.55:
                gx, gz = hq.at(al + rng.uniform(-1.5, 1.5), la + side * rng.uniform(1.3, 2.6))
                if sc.dist_to_path(pts, gx, gz) < 1.7 or near_track(gx, gz, 1.0) or blocks_sight(gx, gz, 1.0):
                    continue
                sc.instance(protos[rng.randrange(3)], g2b(gx, 0.25, gz), rng.uniform(0.9, 1.15), rng.uniform(0, math.tau))
                n += 1
    print("STALKS", n)

    # White flowers: lily pads and clusters near the stalk bases, off the road.
    for _ in range(140):
        s_ = rng.uniform(S0 - 4, s_end + 14)
        x, z = sc.point_at(pts, s_)
        al, la = to_along_lat(x, z)
        gx, gz = hq.at(al + rng.uniform(-3, 3), la + rng.choice((-1, 1)) * rng.uniform(2.2, 9))
        if sc.dist_to_path(pts, gx, gz) < 1.9 or near_track(gx, gz, 0.9):
            continue
        hb.lily(M, g2b(gx, hb.WATER_Y - 0.02, gz), rng.uniform(0.3, 0.6), rng, flower=rng.random() < 0.6)

    # Sun through the canopy, a thin volume so the shafts show.
    sc.sky_and_sun(sky="#4f6a55", sky_strength=0.35, sun="#fff0c4", sun_energy=9.0, sun_angle=1.0,
                   toward=(0.8, 0.35), elevation=52)
    cx, cz = hq.at((a_s + a_e) / 2 + 10, l_s)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=g2b(cx, 8.0, cz))
    vol = bpy.context.active_object
    vol.scale = (110, 110, 18)
    vm = bpy.data.materials.new("pal_haze_volume")
    vm.use_nodes = True
    nt = vm.node_tree
    for nd in list(nt.nodes):
        if nd.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(nd)
    sct = nt.nodes.new("ShaderNodeVolumeScatter")
    sct.inputs["Density"].default_value = float(os.environ.get("FLY_HAZE", "0.07"))
    sct.inputs["Anisotropy"].default_value = 0.55
    sct.inputs["Color"].default_value = lp.hex_rgba("#e8f2d8")
    out = next(nd for nd in nt.nodes if nd.type == "OUTPUT_MATERIAL")
    nt.links.new(sct.outputs[0], out.inputs["Volume"])
    vol.data.materials.append(vm)
    sc.motes(rng, 45, along=(a_s - 5, a_e + 15), lat=(l_s - 10, l_s + 10), height=(0.4, 6),
             color="#f4fff0", strength=1.6)

    # Perspective camera, keyed every frame.
    cd = bpy.data.cameras.new("flycam")
    cd.lens = 26
    cd.clip_start = 0.1
    cd.clip_end = 600
    cam = hq.link(bpy.data.objects.new("flycam", cd))
    scene.camera = cam
    for f in range(1, n_frames + 1):
        (cx, cz), (tx, tz) = cam_track(f)
        p = g2b(cx, CAM_UP + 0.25 * math.sin(f / FPS * 1.3), cz)
        t = g2b(tx, -0.6, tz)
        cam.location = p
        cam.rotation_euler = (t - p).to_track_quat("-Z", "Y").to_euler()
        cam.keyframe_insert("location", frame=f)
        cam.keyframe_insert("rotation_euler", frame=f)
    if os.environ.get("FLY_ENGINE", "") == "eevee":
        for eng in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
            try:
                scene.render.engine = eng
                break
            except TypeError:
                continue
        ee = scene.eevee
        for attr, val in (("taa_render_samples", int(os.environ.get("HQ_SAMPLES", "64"))),
                          ("use_shadows", True), ("use_volumetric_shadows", True),
                          ("volumetric_tile_size", "4"), ("volumetric_samples", 96),
                          ("volumetric_end", 120.0), ("use_raytracing", True),
                          ("use_gtao", True), ("use_bloom", False)):
            try:
                setattr(ee, attr, val)
            except (AttributeError, TypeError):
                pass
    scene.frame_start, scene.frame_end = 1, n_frames
    scene.render.fps = FPS
    scene.render.resolution_x = int(os.environ.get("FLY_W", "1280"))
    scene.render.resolution_y = int(os.environ.get("FLY_H", "720"))
    scene.render.resolution_percentage = int(os.environ.get("HQ_PCT", "100"))

    out_dir = os.environ.get("FLY_OUT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "fly"))
    os.makedirs(out_dir, exist_ok=True)
    blend_dir = os.environ.get("HQ_BLEND_DIR", out_dir)
    os.makedirs(blend_dir, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(blend_dir, "hq_bamboo_fly.blend"))
    want = os.environ.get("FLY_FRAMES", "")
    frames = [int(x) for x in want.split(",") if x.strip()] if want else range(1, n_frames + 1)
    for f in frames:
        path = os.path.join(out_dir, f"f{f:04d}.png")
        if os.path.exists(path) and os.environ.get("FLY_SKIP_DONE"):
            continue
        scene.frame_set(f)
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        hq.dreamy(path, LOOK)
        print("FRAME", f, flush=True)


main()
