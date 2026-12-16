"""Drop 1 "build" (bars 9-16): the real-time kit. Storyboard: docs/storyboard/drop1.html.

    blender -b -P art/blender/build_kit.py

Writes five small .glb files to art/models/ and a preview to art/previews/build_kit.png:

  build_block.glb   road stones block_a/b/c (2 x 2 m top, 1.2 m deep): the road is laid from these
  build_rock.glb    floating debris rock_a (chunk), rock_b (floating island), rock_c (pebble), rock_d (slab)
  build_tower.glb   the plus-plan tower (the section's hero): tower_storey, tower_arm, tower_cap
  build_city.glb    the block city: house_a..d, and pillar_seg (one stone of the stacks that rise to the road)
  build_cloud.glb   cloud_a (one 6-puff cloud; the game varies it by scale and turn)
  build_terrain.glb terrain_a/b: ground columns the corridor is paved with (2 x 2 x 10 m)

Style (docs/handoff.md): low poly, flat shaded, chamfered edges, one palette material per mesh
(material name = palette key). Weathering is a grey vertex colour the game multiplies with the
palette colour: darker underneath and in the window slits, a little noise per face.
Units are metres. Each mesh is its own node named as above, so the game can instance it.
Origins: every mesh sits on its bottom centre; tower_arm's root end is at the origin (it slides out along +X).
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(REPO, 'art', 'models')
PREV = os.path.join(REPO, 'art', 'previews')

PAL = {   # shared palette keys (art/style-bible.md); default colours only, the section palette recolours
    'pal_road': '#cdc5b3',        # road top
    'pal_road_side': '#9c937f',   # road sides, a step darker so the edge reads
    'pal_rock': '#8a8272',        # floating debris
    'pal_stone': '#a69d8b',       # the tower
    'pal_stone_light': '#c4b391', # the block city (weathered sandstone)
    'pal_stone_dark': '#6e675b',  # stone stacks
    'pal_cloud': '#e4e7ec',
}


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1.0]


_mats = {}


def mat(name):
    if name in _mats:
        return _mats[name]
    m = bpy.data.materials.new(name)
    bsdf = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = srgb(PAL[name])
    bsdf.inputs['Roughness'].default_value = 0.9
    m.diffuse_color = srgb(PAL[name])
    _mats[name] = m
    return m


# ---------------------------------------------------------------- bmesh helpers
def newbm():
    bm = bmesh.new()
    bm.faces.layers.int.new('dark')     # made first: adding a layer later invalidates face refs
    return bm


def new_verts(bm, before):
    return [v for v in bm.verts if v not in before]


def add_box(bm, c, s, bevel=0.1, jitter=0.0, rng=None, keep_top=None, dark=False):
    """Chamfered box centred at c with size s. keep_top: z that top vertices must keep exactly."""
    before = set(bm.verts)
    m = Matrix.Translation(Vector(c)) @ Matrix.Diagonal(Vector((s[0], s[1], s[2], 1)))
    bmesh.ops.create_cube(bm, size=1.0, matrix=m)
    vs = new_verts(bm, before)
    if bevel > 0:
        es = list({e for v in vs for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=vs + es, offset=bevel, segments=1, affect='EDGES', profile=0.5)
        vs = new_verts(bm, before)
    top = c[2] + s[2] / 2
    if jitter and rng:
        for v in vs:
            is_top = abs(v.co.z - top) < 1e-4
            v.co.x += rng.uniform(-jitter, jitter)
            v.co.y += rng.uniform(-jitter, jitter)
            if not (is_top and keep_top is not None):
                v.co.z += rng.uniform(-jitter, jitter) * (0.4 if is_top else 1.0)
    if dark:
        tag_faces(bm, {f for v in vs for f in v.link_faces})
    return vs


def tag_faces(bm, faces, val=1):
    lay = bm.faces.layers.int['dark']
    for f in faces:
        f[lay] = val


def slits(bm, faces, depth=0.25, thick=0.35):
    """Inset each face and push it in: a dark window slit."""
    faces = [f for f in faces if f.is_valid]
    if not faces:
        return
    r = bmesh.ops.inset_individual(bm, faces=faces, thickness=thick, depth=-depth)
    tag_faces(bm, faces, 2)


def side_faces(bm, verts, axis, sign, min_area=0.5):
    """Faces among those touching `verts` whose normal points along +/- axis."""
    out = set()
    for v in verts:
        for f in v.link_faces:
            n = f.normal
            if n[axis] * sign > 0.9 and f.calc_area() > min_area:
                out.add(f)
    return list(out)


def colour(bm, rng, lo=0.6, noise=0.05, slit=0.32):
    """Grey weathering: dark underneath, lighter on top, a little noise per face, dark slits."""
    bm.verts.ensure_lookup_table()
    zs = [v.co.z for v in bm.verts]
    z0, z1 = min(zs), max(zs)
    lay = bm.loops.layers.float_color.new('Color')
    dk = bm.faces.layers.int.get('dark')
    for f in bm.faces:
        n = rng.uniform(-noise, noise)
        mark = f[dk] if dk else 0
        down = f.normal.z < -0.5
        for lp in f.loops:
            t = (lp.vert.co.z - z0) / max(1e-6, z1 - z0)
            g = lo + (1 - lo) * t ** 0.7 + n
            if down:
                g *= 0.75
            if mark == 2:
                g = slit
            elif mark == 1:
                g *= 0.82
            g = max(0.0, min(1.0, g))
            lp[lay] = (g, g, g, 1.0)


def finish(name, bm, material, rng, smooth=False, side=None, ground=True, **kw):
    if ground:                                   # origin at the bottom centre (style bible)
        zmin = min(v.co.z for v in bm.verts)
        for v in bm.verts:
            v.co.z -= zmin
    colour(bm, rng, **kw)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    me.color_attributes.active_color = me.color_attributes['Color']
    me.materials.append(mat(material))
    if side:
        me.materials.append(mat(side))
        for p in me.polygons:
            p.material_index = 0 if p.normal.z > 0.7 else 1
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def tris(ob):
    return sum(len(p.vertices) - 2 for p in ob.data.polygons)


# ---------------------------------------------------------------- road stones
def block(name, seed, kind):
    rng = random.Random(seed)
    bm = newbm()
    H = 1.2
    if kind == 'a':                                   # one clean stone
        add_box(bm, (0, 0, H / 2), (1.94, 1.94, H), bevel=0.09, jitter=0.03, rng=rng, keep_top=True)
    elif kind == 'b':                                 # a stone with a big chip off one corner underneath
        add_box(bm, (0, 0, H / 2), (1.94, 1.94, H), bevel=0.09, jitter=0.03, rng=rng, keep_top=True)
        add_box(bm, (0.2, -0.18, 0.12), (1.4, 1.45, 0.5), bevel=0.12, jitter=0.08, rng=rng, dark=True)
    else:                                             # a top slab on a rougher, smaller footing
        add_box(bm, (0, 0, H - 0.22), (1.94, 1.94, 0.44), bevel=0.08, jitter=0.02, rng=rng, keep_top=True)
        add_box(bm, (0.05, 0.04, 0.42), (1.7, 1.66, 0.86), bevel=0.14, jitter=0.07, rng=rng, dark=True)
    return finish(name, bm, 'pal_road', rng, side='pal_road_side', lo=0.62, noise=0.035)


# ---------------------------------------------------------------- floating debris
def rock_chunk(name, seed):
    rng = random.Random(seed)
    bm = newbm()
    add_box(bm, (0, 0, 0), (1.0, 0.9, 0.85), bevel=0.18, jitter=0.11, rng=rng)
    return finish(name, bm, 'pal_rock', rng, lo=0.55, noise=0.06)


def rock_island(name, seed):
    """A flat-topped floating chunk with a pointed underside (centred around its middle)."""
    rng = random.Random(seed)
    bm = newbm()
    n = 7
    rings = [(0.35, 1.0, 0.04), (0.18, 1.06, 0.06), (-0.35, 0.82, 0.10), (-0.9, 0.45, 0.10)]
    loops = []
    for z, r, j in rings:
        ring = []
        for i in range(n):
            a = 2 * math.pi * i / n + rng.uniform(-0.12, 0.12)
            rr = r * rng.uniform(0.86, 1.08)
            ring.append(bm.verts.new((rr * math.cos(a), rr * math.sin(a) * 0.85, z + rng.uniform(-j, j) * (0 if z == 0.35 else 1))))
        loops.append(ring)
    tip = bm.verts.new((rng.uniform(-0.12, 0.12), rng.uniform(-0.1, 0.1), -1.4))
    bm.faces.new(list(loops[0]))
    for A, B in zip(loops, loops[1:]):
        for i in range(n):
            bm.faces.new((A[i], A[(i + 1) % n], B[(i + 1) % n], B[i])[::-1])
    for i in range(n):
        bm.faces.new((loops[-1][(i + 1) % n], loops[-1][i], tip))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
    for v in bm.verts:
        v.co.z += 0.5
    return finish(name, bm, 'pal_rock', rng, lo=0.42, noise=0.05)


def rock_pebble(name, seed):
    rng = random.Random(seed)
    bm = newbm()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.55)
    for v in bm.verts:
        v.co = Vector((v.co.x * 1.0, v.co.y * 0.82, v.co.z * 0.7)) + Vector([rng.uniform(-0.07, 0.07) for _ in range(3)])
    return finish(name, bm, 'pal_rock', rng, lo=0.6, noise=0.06)


def rock_slab(name, seed):
    rng = random.Random(seed)
    bm = newbm()
    add_box(bm, (0, 0, 0), (1.6, 1.0, 0.42), bevel=0.1, jitter=0.07, rng=rng)
    return finish(name, bm, 'pal_rock', rng, lo=0.6, noise=0.05)


# ---------------------------------------------------------------- the tower (plus-shaped in plan)
def plus(bm, z0, h, core, wing_l, wing_w, rng, bevel=0.35, jit=0.12, core_up=0.5):
    c = add_box(bm, (0, 0, z0 + (h + core_up) / 2), (core, core, h + core_up), bevel=bevel, jitter=jit, rng=rng)
    w1 = add_box(bm, (0, 0, z0 + h / 2), (wing_l, wing_w, h), bevel=bevel, jitter=jit, rng=rng)
    w2 = add_box(bm, (0, 0, z0 + h / 2), (wing_w, wing_l, h), bevel=bevel, jitter=jit, rng=rng)
    return c, w1, w2


def tower_base(name, seed):
    rng = random.Random(seed)
    bm = newbm()
    # 80 m tall, in four drums that step in a little; a ledge between drums
    z = 0
    for i, (h, k) in enumerate([(26, 1.0), (22, 0.96), (18, 0.93), (14, 0.9)]):
        plus(bm, z, h, 14 * k, 22 * k, 8 * k, rng, bevel=0.45, jit=0.25, core_up=0)
        z += h
        add_box(bm, (0, 0, z - 0.6), (15.2 * k, 15.2 * k, 1.2), bevel=0.25, jitter=0.1, rng=rng, dark=True)
    return finish(name, bm, 'pal_stone', rng, lo=0.45, noise=0.04)


def tower_storey(name, seed):
    rng = random.Random(seed)
    bm = newbm()
    c, w1, w2 = plus(bm, 0, 9, 13, 21, 7.5, rng)
    for vs, ax in ((w1, 0), (w2, 1)):
        for sg in (1, -1):
            slits(bm, side_faces(bm, vs, ax, sg, min_area=20), depth=0.5, thick=1.6)
    return finish(name, bm, 'pal_stone', rng, lo=0.62, noise=0.04)


def tower_arm(name, seed):
    """A beam along +X from its root at the origin: 14 m long, 6 x 6, with a bigger end stone."""
    rng = random.Random(seed)
    bm = newbm()
    add_box(bm, (7, 0, 0), (14, 5.6, 5.6), bevel=0.3, jitter=0.12, rng=rng)
    add_box(bm, (13.2, 0, 0), (3.2, 7.2, 7.2), bevel=0.35, jitter=0.12, rng=rng)
    return finish(name, bm, 'pal_stone', rng, lo=0.6, noise=0.04)


def tower_cap(name, seed):
    rng = random.Random(seed)
    bm = newbm()
    z = 0
    for w, h in ((12, 3.2), (8.4, 3.0), (5, 3.0)):
        add_box(bm, (0, 0, z + h / 2), (w, w, h), bevel=0.3, jitter=0.1, rng=rng)
        z += h
    add_box(bm, (0, 0, z + 5), (1.8, 1.8, 10), bevel=0.2, jitter=0.05, rng=rng)
    return finish(name, bm, 'pal_stone', rng, lo=0.6, noise=0.04)


# ---------------------------------------------------------------- the block city
def house(name, seed, kind):
    rng = random.Random(seed)
    bm = newbm()
    if kind == 'a':
        v = add_box(bm, (0, 0, 3.5), (8, 8, 7), bevel=0.3, jitter=0.12, rng=rng)
        slits(bm, side_faces(bm, v, 0, 1, 20), depth=0.3, thick=2.4)
        slits(bm, side_faces(bm, v, 1, -1, 20), depth=0.3, thick=2.6)
    elif kind == 'b':
        v = add_box(bm, (0, 0, 3), (9, 7, 6), bevel=0.3, jitter=0.12, rng=rng)
        u = add_box(bm, (1.2, 0.4, 8.5), (5.6, 5.4, 5), bevel=0.3, jitter=0.12, rng=rng)
        slits(bm, side_faces(bm, v, 1, -1, 20), depth=0.3, thick=2.0)
        slits(bm, side_faces(bm, u, 0, -1, 10), depth=0.3, thick=1.7)
    elif kind == 'c':
        v = add_box(bm, (0, 0, 9), (6, 6, 18), bevel=0.3, jitter=0.12, rng=rng)
        for ax, sg in ((0, 1), (1, -1), (0, -1)):
            slits(bm, side_faces(bm, v, ax, sg, 20), depth=0.3, thick=2.2)
        add_box(bm, (0, 0, 18.4), (6.8, 6.8, 0.8), bevel=0.15, rng=rng)
    else:
        v = add_box(bm, (0, 0, 3), (8, 8, 6), bevel=0.3, jitter=0.12, rng=rng)
        slits(bm, side_faces(bm, v, 0, -1, 20), depth=0.3, thick=2.4)
        before = set(bm.verts)
        bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=4, radius=3.2,
                                  matrix=Matrix.Translation((0, 0, 6.0)))
        for vv in new_verts(bm, before):
            if vv.co.z < 6.0:
                vv.co.z = 6.0
    return finish(name, bm, 'pal_stone_light', rng, lo=0.55, noise=0.05)


def pillar_seg(name, seed):
    rng = random.Random(seed)
    bm = newbm()
    add_box(bm, (0, 0, 2.25), (5, 5, 4.5), bevel=0.35, jitter=0.2, rng=rng)
    return finish(name, bm, 'pal_stone_dark', rng, lo=0.55, noise=0.05)


# ---------------------------------------------------------------- the corridor terrain (docs/handoff.md "建模范围")
def terrain(name, seed, kind):
    """One ground column: 2 x 2 m top, 10 m tall, chamfered top edges; the game scales it to 2 or 4 m cells
    and sinks it so only the top metres show above the fog. kind b has a lower step on one corner."""
    rng = random.Random(seed)
    bm = newbm()
    add_box(bm, (0, 0, 5), (2, 2, 10), bevel=0.08, jitter=0.0, rng=rng)
    if kind == 'b':
        add_box(bm, (0.45, 0.45, 9.9), (1.0, 1.0, 0.5), bevel=0.06, rng=rng)
    return finish(name, bm, 'pal_stone_light', rng, lo=0.35, noise=0.03)


# ---------------------------------------------------------------- clouds
def cloud(name, seed, n):
    rng = random.Random(seed)
    bm = newbm()
    for i in range(n):
        r = rng.uniform(0.45, 0.8) * (1.15 if i == 0 else 1)
        c = Vector((rng.uniform(-1.1, 1.1), rng.uniform(-0.5, 0.5), rng.uniform(0.0, 0.35)))
        if i == 0:
            c = Vector((0, 0, 0.25))
        before = set(bm.verts)
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r, matrix=Matrix.Translation(c))
        for v in new_verts(bm, before):
            if v.co.z < -0.05:
                v.co.z = -0.05 + (v.co.z + 0.05) * 0.25
    return finish(name, bm, 'pal_cloud', rng, smooth=True, lo=0.82, noise=0.0)


# ---------------------------------------------------------------- build, export, preview
def export(path, obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True, export_vertex_color='ACTIVE', export_normals=True,
                              export_materials='EXPORT', export_image_format='NONE')


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(PREV, exist_ok=True)
    kits = {
        'build_block': [block('block_a', 1, 'a'), block('block_b', 2, 'b'), block('block_c', 3, 'c')],
        'build_rock': [rock_chunk('rock_a', 11), rock_island('rock_b', 12), rock_pebble('rock_c', 13), rock_slab('rock_d', 14)],
        'build_tower': [tower_storey('tower_storey', 22), tower_arm('tower_arm', 23), tower_cap('tower_cap', 24)],
        'build_city': [house('house_a', 31, 'a'), house('house_b', 32, 'b'), house('house_c', 33, 'c'), house('house_d', 34, 'd'), pillar_seg('pillar_seg', 35)],
        'build_cloud': [cloud('cloud_a', 41, 6)],
        'build_terrain': [terrain('terrain_a', 51, 'a'), terrain('terrain_b', 52, 'b')],
    }
    total = 0
    for k, obs in kits.items():
        p = os.path.join(OUT, k + '.glb')
        export(p, obs)
        sz = os.path.getsize(p)
        total += sz
        print('%-12s %6.1f KB  ' % (k, sz / 1024) + '  '.join('%s:%d' % (o.name, tris(o)) for o in obs))
    print('TOTAL %.1f KB' % (total / 1024))
    preview(kits)


def preview(kits):
    """All pieces side by side (scaled to read), Workbench, for a quick look at shapes."""
    sc = bpy.context.scene
    x = 0
    show = [('block_a', 3), ('block_b', 3), ('block_c', 3), ('rock_a', 4), ('rock_b', 3), ('rock_c', 4), ('rock_d', 3),
            ('tower_storey', 0.35), ('tower_arm', 0.35), ('tower_cap', 0.35),
            ('house_a', 0.6), ('house_b', 0.6), ('house_c', 0.4), ('house_d', 0.6), ('pillar_seg', 0.9), ('cloud_a', 3)]
    for name, s in show:
        o = bpy.data.objects[name].copy()
        sc.collection.objects.link(o)
        o.scale = (s, s, s)
        o.location = (x, 0, 0)
        x += 8
    for k, obs in kits.items():
        for o in obs:
            o.hide_render = True
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    sc.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = x + 4
    cam.location = (x / 2 - 4, -60, 24)
    cam.rotation_euler = (math.radians(70), 0, 0)
    sc.camera = cam
    try:
        sc.render.engine = 'BLENDER_WORKBENCH'
    except TypeError:
        pass
    sh = sc.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'VERTEX'
    sh.show_cavity = True
    sh.show_shadows = True
    sc.render.resolution_x, sc.render.resolution_y = 1800, 420
    sc.render.filepath = os.path.join(PREV, 'build_kit.png')
    bpy.ops.render.render(write_still=True)


main()
