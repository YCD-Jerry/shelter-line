"""Verse 2 (bars 49-52) real-time models: bamboo stalk, leaf spray, white water flower.

blender -b -P art/blender/bamboo2_kit.py

Exports art/models/bamboo2_stalk.glb, bamboo2_leaves.glb, bamboo2_flower.glb, bamboo2_bank.glb (mossy
earth block the grove stands on), bamboo2_rock.glb (river stone) and a preview
art/previews/bamboo2_kit.png. Low-poly, flat-shaded, palette materials only (pal_* names are the
palette keys the game recolours). Origin at the base centre, front faces -Y (docs/handoff.md).
The game instances these hundreds of times, so they are kept tiny.

Also holds the small helpers icecliff2_kit.py reuses (mesh_from, mat, export_glb, preview, block).
"""
import math
import os
import random

import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, '..', '..'))
MODELS = os.path.join(REPO, 'art', 'models')
PREVIEWS = os.path.join(REPO, 'art', 'previews')


# ------------------------------------------------------------------ helpers (shared)
def hex_rgba(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*lin, a)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, col, rough=0.7, emit=None, emit_strength=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = hex_rgba(col)
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = hex_rgba(emit)
        b.inputs['Emission Strength'].default_value = emit_strength
    m.diffuse_color = hex_rgba(col)
    return m


def mesh_from(name, verts, faces, mats, face_mat=None, parent=None):
    """verts in Blender coords (Z up). faces: lists of vertex indices. face_mat: material index per face."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for m in mats:
        me.materials.append(m)
    if face_mat:
        for p, k in zip(me.polygons, face_mat):
            p.material_index = k
    for p in me.polygons:
        p.use_smooth = False
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


def ring(n, r, z, phase=0.0, jitter=0.0, rnd=None, squash=1.0):
    out = []
    for i in range(n):
        a = phase + 2 * math.pi * i / n
        rr = r * (1 + (rnd.uniform(-jitter, jitter) if rnd else 0))
        out.append((math.cos(a) * rr, math.sin(a) * rr * squash, z))
    return out


def export_glb(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
        for c in o.children_recursive:
            c.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True, export_materials='EXPORT', export_animations=False,
                              export_cameras=False, export_lights=False)
    tris = 0
    for o in objs + [c for o in objs for c in o.children_recursive]:
        if o.type == 'MESH':
            tris += sum(len(p.vertices) - 2 for p in o.data.polygons)
    print('EXPORT', os.path.basename(path), 'tris', tris, 'bytes', os.path.getsize(path))
    return tris


def preview(path, bg='#1a2a22', cam_loc=(0, -30, 10), look=(0, 0, 4), lens=40, sun=(0.6, 0.2, 0.9)):
    sc = bpy.context.scene
    for eng in ('BLENDER_WORKBENCH',):
        try:
            sc.render.engine = eng
        except TypeError:
            pass
    sh = sc.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'MATERIAL'
    sh.show_shadows = True
    sh.background_type = 'VIEWPORT'
    sh.background_color = hex_rgba(bg)[:3]
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720
    cd = bpy.data.cameras.new('cam'); cd.lens = lens
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam)
    cam.location = cam_loc
    d = [look[i] - cam_loc[i] for i in range(3)]
    yaw = math.atan2(d[1], d[0]); pitch = math.atan2(d[2], math.hypot(d[0], d[1]))
    cam.rotation_euler = (math.pi / 2 + pitch, 0, yaw - math.pi / 2)
    sc.camera = cam
    sc.render.filepath = path
    sc.render.image_settings.file_format = 'PNG'
    bpy.ops.render.render(write_still=True)
    print('PREVIEW', path)


# ------------------------------------------------------------------ bamboo stalk
def stalk(rnd):
    """14 m stalk, 6 sides, 4 internodes; node rings are short wider bands."""
    mb = mat('pal_bamboo', '#4f6e3b', 0.55)
    mn = mat('pal_bamboo_node', '#2c4526', 0.6)
    n = 6; R = 0.19
    verts, faces, fm = [], [], []
    heights = [0, 3.2, 6.6, 10.2, 14.0]
    rings = []
    for k, h in enumerate(heights):
        r = R * (1 - 0.18 * h / 14)
        if 0 < k < len(heights) - 1:
            # node: below band, wide band, above band
            for dz, rr in ((-0.12, r), (-0.05, r * 1.16), (0.05, r * 1.16), (0.12, r)):
                rings.append((h + dz, rr, 1 if rr > r else 0))
        else:
            rings.append((h, r if k == 0 else r * 0.7, 0))
    for (z, r, _) in rings:
        verts += ring(n, r, z, phase=0.3)
    for j in range(len(rings) - 1):
        node = rings[j][2] and rings[j + 1][2]
        for i in range(n):
            a = j * n + i; b = j * n + (i + 1) % n
            faces.append([a, b, b + n, a + n]); fm.append(1 if node else 0)
    top = len(verts); verts.append((0, 0, heights[-1] + 0.02))
    last = (len(rings) - 1) * n
    for i in range(n):
        faces.append([last + i, last + (i + 1) % n, top]); fm.append(1)
    return mesh_from('bamboo2_stalk', verts, faces, [mb, mn], fm)


# ------------------------------------------------------------------ leaf spray
def leaves(rnd):
    """A drooping spray of 9 blades around a short twig; about 3 m across. Origin = twig base."""
    ml = mat('pal_bamboo_leaf', '#40612f', 0.6)
    ml2 = mat('pal_bamboo_leaf_lit', '#7f9a45', 0.6)
    verts, faces, fm = [], [], []
    for i in range(9):
        a = 2 * math.pi * i / 9 + rnd.uniform(-0.25, 0.25)
        L = rnd.uniform(1.2, 1.7); Wd = 0.17
        droop = rnd.uniform(0.35, 0.7)
        ca, sa = math.cos(a), math.sin(a)
        base = (ca * 0.15, sa * 0.15, rnd.uniform(-0.1, 0.25))
        def P(t, side):
            # along the blade t in 0..1, side in -1..1
            r = 0.15 + L * t
            z = base[2] + 0.25 * t - droop * t * t
            w = Wd * side * math.sin(math.pi * min(1, t * 1.15))
            return (ca * r - sa * w, sa * r + ca * w, z)
        k = len(verts)
        verts += [P(0, 0), P(0.35, -1), P(0.35, 1), P(0.75, -0.8), P(0.75, 0.8), P(1.0, 0)]
        for f in ([0, 1, 2], [1, 3, 4, 2], [3, 5, 4]):
            faces.append([k + v for v in f]); fm.append(1 if i % 3 == 0 else 0)
    mz = min(v[2] for v in verts)            # origin at the bottom (style bible); the game lifts it back
    verts = [(v[0], v[1], v[2] - mz) for v in verts]
    return mesh_from('bamboo2_leaves', verts, faces, [ml, ml2], fm)


# ------------------------------------------------------------------ white flower on a floating pad
def flower(rnd):
    """Two separate nodes: 'pad' (floating leaf disc, 0.9 m) and 'flower' (origin at its base,
    scale 0 -> 1 to open). Exported together under one root."""
    mp = mat('pal_lily_pad', '#355f34', 0.5)
    mw = mat('pal_flower', '#ffffff', 0.45)
    mh = mat('pal_flower_heart', '#ffe07a', 0.5)
    root = bpy.data.objects.new('bamboo2_flower', None)
    bpy.context.scene.collection.objects.link(root)
    # pad: 10-gon disc with a notch
    n = 10; verts = [(0, 0, 0.02)]
    for i in range(n):
        a = 2 * math.pi * i / n + 0.35
        r = 0.9 if i not in (0,) else 0.25
        verts.append((math.cos(a) * r, math.sin(a) * r, 0.0))
    faces = [[0, 1 + i, 1 + (i + 1) % n] for i in range(n)]
    mesh_from('pad', verts, faces, [mp], parent=root)
    # flower: 6 outer + 6 inner pointed petals, cupped, and a heart
    verts, faces, fm = [], [], []
    for layer, (cnt, L, lift, ph, wd) in enumerate(((6, 0.55, 0.32, 0.0, 0.2), (6, 0.38, 0.5, math.pi / 6, 0.15))):
        for i in range(cnt):
            a = ph + 2 * math.pi * i / cnt
            ca, sa = math.cos(a), math.sin(a)
            def Q(r, w, z):
                return (ca * r - sa * w, sa * r + ca * w, z)
            k = len(verts)
            verts += [Q(0.05, 0, 0.06), Q(L * 0.5, -wd, 0.06 + lift * 0.35), Q(L * 0.5, wd, 0.06 + lift * 0.35), Q(L, 0, 0.06 + lift)]
            faces += [[k, k + 1, k + 3, k + 2]]; fm.append(0)
    k = len(verts)
    verts += ring(6, 0.1, 0.1, 0.2) + [(0, 0, 0.2)]
    for i in range(6):
        faces.append([k + i, k + (i + 1) % 6, k + 6]); fm.append(1)
    mesh_from('flower', verts, faces, [mw, mh], fm, parent=root)
    return root

# ------------------------------------------------------------------ corridor blocks (shared with icecliff2_kit)
def block(name, rnd, mats_, n=7, jitter=0.12, chamfer=0.12, top_jit=0.06, sx=1.0, sy=1.0, peaks=0, side_mat=None):
    """A low faceted block, footprint about 1 x 1 m (times sx, sy), 1 m tall, bevelled top edge.
    Material 0 = top, 1 = sides (or side_mat(rnd) per side face). The game scales it to any size, so one
    module gives banks, stones and ice blocks of many heights. peaks > 0 makes a jagged top (ice walls)."""
    base = [(math.cos(2 * math.pi * i / n + 0.3) * 0.5 * sx * (1 + rnd.uniform(-jitter, jitter)),
             math.sin(2 * math.pi * i / n + 0.3) * 0.5 * sy * (1 + rnd.uniform(-jitter, jitter))) for i in range(n)]
    verts, faces, fm = [], [], []
    rings = [(0.0, 1.0), (1.0 - chamfer, 1.0), (1.0, 1.0 - chamfer * 1.6)]
    for z, k in rings:
        for (x, y) in base:
            dz = rnd.uniform(-top_jit, top_jit) if z > 0 else 0
            if peaks and z > 0:
                dz += 0.35 * abs(math.sin(math.atan2(y, x) * peaks + rnd.uniform(-0.3, 0.3)))
            verts.append((x * k, y * k, z + dz))
    for j in range(len(rings) - 1):
        for i in range(n):
            a = j * n + i; b = j * n + (i + 1) % n
            faces.append([a, b, b + n, a + n]); fm.append(1 if j == 0 else 0)
    c = len(verts); top = (len(rings) - 1) * n
    verts.append((0, 0, 1.0 + (0.25 if peaks else rnd.uniform(0, top_jit))))
    for i in range(n):
        faces.append([top + i, top + (i + 1) % n, c]); fm.append(0)
    ob = mesh_from(name, verts, faces, mats_, fm)
    if side_mat:
        for p in ob.data.polygons:
            if p.material_index == 1:
                p.material_index = side_mat(rnd, p)
    return ob


def bank(rnd):
    """Mossy earth bank the bamboo stands on; the water laps its sides."""
    return block('bamboo2_bank', rnd, [mat('pal_moss', '#3d5a2e', 0.8), mat('pal_bank', '#2a2b20', 0.9)], n=8, jitter=0.16)


def rock(rnd):
    """Flat river stone."""
    return block('bamboo2_rock', rnd, [mat('pal_stone_top', '#7c8270', 0.8), mat('pal_stone', '#565b4e', 0.85)], n=8, jitter=0.2, chamfer=0.3, top_jit=0.04)


def main():
    rnd = random.Random(49)
    os.makedirs(MODELS, exist_ok=True); os.makedirs(PREVIEWS, exist_ok=True)
    reset()
    s = stalk(rnd)
    export_glb([s], os.path.join(MODELS, 'bamboo2_stalk.glb'))
    reset()
    lv = leaves(rnd)
    export_glb([lv], os.path.join(MODELS, 'bamboo2_leaves.glb'))
    reset()
    fl = flower(rnd)
    export_glb([fl], os.path.join(MODELS, 'bamboo2_flower.glb'))
    reset(); export_glb([bank(rnd)], os.path.join(MODELS, 'bamboo2_bank.glb'))
    reset(); export_glb([rock(rnd)], os.path.join(MODELS, 'bamboo2_rock.glb'))
    # preview: a small grove with leaves on top and flowers in front
    reset()
    st = stalk(rnd); lv = leaves(rnd); fl = flower(rnd)
    lv.location = (0, 0, 9.5)
    for i in range(14):
        a = rnd.uniform(0, 6.28); r = rnd.uniform(1.5, 9)
        o = st.copy(); o.data = st.data; bpy.context.scene.collection.objects.link(o)
        o.location = (math.cos(a) * r, math.sin(a) * r + 4, 0); o.rotation_euler = (rnd.uniform(-.05, .05), rnd.uniform(-.05, .05), 0)
        l2 = lv.copy(); bpy.context.scene.collection.objects.link(l2)
        l2.location = (o.location.x, o.location.y, rnd.uniform(8, 13)); l2.rotation_euler = (0, 0, rnd.uniform(0, 6))
    fl.location = (-1.5, -6, 0); fl.scale = (2, 2, 2)
    preview(os.path.join(PREVIEWS, 'bamboo2_kit.png'), bg='#14261c', cam_loc=(0, -22, 4), look=(0, 0, 5))


if __name__ == '__main__':
    main()
