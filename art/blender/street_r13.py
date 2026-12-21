# Round 13 (2026-12-20): Japanese street props for game/v3, modelled in Blender (bpy), exported as plain JSON
# (triangles, smooth/auto-smoothed corner normals, one part per material) for world.js to load.
# Run: /home/user/bpyenv/bin/python street_r13.py out.json
import bpy, bmesh, math, json, sys, base64, struct
from mathutils import Vector, Matrix

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

MATS = {}
def M(name, rgb, rough=0.6, metal=0.0, emit=0.0):
    MATS[name] = dict(c=rgb, r=rough, m=metal, e=emit)
    if name not in bpy.data.materials:
        bpy.data.materials.new(name)
    return bpy.data.materials[name]

def hexc(h): return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]

def obj_from_bm(bm, name, mat, smooth=True):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    for p in me.polygons: p.use_smooth = smooth
    return ob

def cyl(name, mat, r0, r1, h, seg=24, at=(0, 0, 0), rot=None, cap=True, bevel=0.0, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r0, radius2=r1, depth=h)
    bmesh.ops.translate(bm, vec=Vector((0, 0, h / 2)), verts=bm.verts)
    ob = obj_from_bm(bm, name, mat, smooth)
    if bevel > 0: bev(ob, bevel)
    if rot: ob.rotation_euler = rot
    ob.location = at
    return ob

def box(name, mat, sx, sy, sz, at=(0, 0, 0), bevel=0.02, rot=None, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector((sx, sy, sz)), verts=bm.verts)
    ob = obj_from_bm(bm, name, mat, True)
    if bevel > 0: bev(ob, bevel, seg)
    if rot: ob.rotation_euler = rot
    ob.location = at
    return ob

def bev(ob, w, seg=2):
    m = ob.modifiers.new('bev', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(40)
    m.harden_normals = False

def torus(name, mat, R, r, at=(0, 0, 0), rot=None, seg=32, ring=10):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=seg, minor_segments=ring, location=at)
    ob = bpy.context.active_object; ob.name = name; ob.data.materials.append(mat)
    for p in ob.data.polygons: p.use_smooth = True
    if rot: ob.rotation_euler = rot
    return ob

def tube_between(name, mat, a, b, r, seg=10):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length
    ob = cyl(name, mat, r, r, L, seg)
    ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); ob.location = a
    return ob

def export(models, path):
    out = {}
    dg = bpy.context.evaluated_depsgraph_get()
    for mname, objs in models.items():
        parts = {}
        for ob in objs:
            ev = ob.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles()
            mw = ob.matrix_world; nm = mw.to_3x3().inverted().transposed()
            cn = me.corner_normals
            for tri in me.loop_triangles:
                mat = ob.material_slots[tri.material_index].material if ob.material_slots else None
                key = mat.name if mat else 'default'
                P = parts.setdefault(key, ([], []))
                for li in tri.loops:
                    v = mw @ me.vertices[me.loops[li].vertex_index].co
                    n = (nm @ Vector(cn[li].vector)).normalized()
                    P[0].extend((v.x, v.z, -v.y)); P[1].extend((n.x, n.z, -n.y))
            ev.to_mesh_clear()
        out[mname] = [dict(mat=MATS[k], p=base64.b64encode(struct.pack('<%df' % len(p), *p)).decode(), n=base64.b64encode(struct.pack('<%df' % len(n), *n)).decode())
                      for k, (p, n) in parts.items()]
    with open(path, 'w') as f: json.dump(out, f)

reset()
models = {}
X = math.pi / 2

# ---- the utility pole: tapered concrete with a seam, crossarms with insulators, a transformer, step bolts, the
# yellow and black guard sleeve at the foot, a blue address plate
conc = M('conc', hexc(0xb4afa6), 0.88); dark = M('poleDark', hexc(0x4a4a4e), 0.55, 0.35); ins = M('insul', hexc(0xf0eee8), 0.3)
trf = M('trans', hexc(0x8e9496), 0.45, 0.45); yel = M('guardY', hexc(0xf2cf3a), 0.55); blk = M('guardK', hexc(0x262628), 0.6)
blue = M('plateB', hexc(0x2f62b8), 0.45); wht = M('plateW', hexc(0xf4f4f0), 0.5)
H = 9.2; o = []
o.append(cyl('shaft', conc, 0.155, 0.1, H, 28))
for y, L in ((H - 0.5, 1.9), (H - 1.25, 1.5)):
    o.append(box('arm', dark, L, 0.09, 0.11, (0, 0, y), 0.015))
    for x in (-L / 2 + 0.1, 0, L / 2 - 0.1):
        if abs(x) < 0.01: continue
        o.append(cyl('pin', dark, 0.015, 0.015, 0.08, 8, (x, 0, y + 0.05)))
        for k in range(3): o.append(cyl('disc', ins, 0.05 - k * 0.008, 0.05 - k * 0.008, 0.03, 16, (x, 0, y + 0.09 + k * 0.045), bevel=0.008))
        o.append(cyl('cap', ins, 0.028, 0.02, 0.05, 12, (x, 0, y + 0.22)))
    tube_between('brace', dark, (-L / 2 + 0.25, 0, y - 0.03), (0, 0, y - 0.55), 0.018)
    o.append(bpy.data.objects['brace']); bpy.data.objects['brace'].name = 'brace_' + str(y)
    tube_between('brace2', dark, (L / 2 - 0.25, 0, y - 0.03), (0, 0, y - 0.55), 0.018)
    o.append(bpy.data.objects['brace2']); bpy.data.objects['brace2'].name = 'brace2_' + str(y)
# transformer drum hung on a bracket, with its bushings
o.append(cyl('drum', trf, 0.26, 0.26, 0.85, 28, (0.42, 0, H - 2.95), bevel=0.03))
o.append(cyl('lid', trf, 0.28, 0.24, 0.08, 28, (0.42, 0, H - 2.1), bevel=0.02))
for k in range(4): o.append(cyl('fin', trf, 0.27, 0.27, 0.025, 28, (0.42, 0, H - 2.85 + k * 0.18)))
for dx in (-0.1, 0.1): o.append(cyl('bush', ins, 0.03, 0.022, 0.16, 12, (0.42 + dx, 0, H - 2.04)))
o.append(box('bracket', dark, 0.36, 0.06, 0.08, (0.22, 0, H - 2.45), 0.01))
o.append(box('bracket2', dark, 0.36, 0.06, 0.08, (0.22, 0, H - 2.85), 0.01))
# step bolts up the side
for k in range(14):
    z = 2.1 + k * 0.42; a = (k % 2) * math.pi
    ob = cyl('step', dark, 0.014, 0.014, 0.22, 8, (0, 0, z), rot=(0, X, a)); o.append(ob)
# guard sleeve: yellow with black diagonal bands (rings)
o.append(cyl('sleeve', yel, 0.172, 0.168, 1.7, 32, (0, 0, 0.15)))
for k in range(5): o.append(cyl('band', blk, 0.174, 0.174, 0.12, 32, (0, 0, 0.32 + k * 0.32), rot=(0.25, 0, 0)))
# the address plate: blue with a white strip, strapped on
o.append(box('plate', blue, 0.26, 0.012, 0.62, (0, -0.16, 2.6), 0.008))
o.append(box('strip', wht, 0.2, 0.004, 0.1, (0, -0.168, 2.78), 0.003))
for z in (2.4, 2.8): o.append(cyl('strap', dark, 0.158, 0.158, 0.025, 28, (0, 0, z)))
models['pole'] = o

# ---- the curve mirror: an orange pole, a round convex mirror in an orange rim, tilted down to the corner
orng = M('mirrorO', hexc(0xec7a2a), 0.45); glass = M('mirrorG', hexc(0xcfe0ec), 0.05, 0.9)
o = [cyl('mpole', orng, 0.045, 0.045, 3.0, 20)]
o.append(cyl('mfoot', M('mfootC', hexc(0x8a8680), 0.9), 0.16, 0.2, 0.08, 20))
rim = torus('mrim', orng, 0.4, 0.045, (0, -0.14, 3.0), rot=(X - 0.25, 0, 0)); o.append(rim)
bpy.ops.mesh.primitive_uv_sphere_add(radius=1, segments=32, ring_count=16, location=(0, 0, 0))
sp = bpy.context.active_object; sp.data.materials.append(glass)
for p in sp.data.polygons: p.use_smooth = True
sp.scale = (0.4, 0.4, 0.09); sp.rotation_euler = (X - 0.25, 0, 0); sp.location = (0, -0.16, 3.0)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
o.append(sp)
o.append(box('mback', orng, 0.84, 0.06, 0.84, (0, -0.08, 3.0), 0.2, rot=(-0.25, 0, 0), seg=6))
o.append(box('marm', orng, 0.07, 0.2, 0.07, (0, -0.06, 2.95), 0.01))
models['mirror'] = o

# ---- the stop sign: red inverted triangle with a white rim on a grey pipe
red = M('signR', hexc(0xd8302a), 0.45); pipe = M('pipe', hexc(0x9a9ea2), 0.4, 0.5)
o = [cyl('spole', pipe, 0.032, 0.032, 2.55, 16)]
def tri_plate(name, mat, s, t, at, z0=0):
    bm = bmesh.new(); pts = [(-s / 2, 0, s * 0.433), (s / 2, 0, s * 0.433), (0, 0, -s * 0.433)]
    vs = [bm.verts.new((x, y - t / 2, z)) for x, y, z in pts] + [bm.verts.new((x, y + t / 2, z)) for x, y, z in pts]
    bm.faces.new(vs[:3][::-1]); bm.faces.new(vs[3:])
    for i in range(3): bm.faces.new((vs[i], vs[(i + 1) % 3], vs[3 + (i + 1) % 3], vs[3 + i]))
    ob = obj_from_bm(bm, name, mat, False); ob.location = at; return ob
o.append(tri_plate('swhite', wht, 0.82, 0.02, (0, -0.05, 2.3)))
o.append(tri_plate('sred', red, 0.66, 0.026, (0, -0.052, 2.3)))
o.append(box('sclamp', pipe, 0.1, 0.05, 0.04, (0, -0.03, 2.45), 0.008)); o.append(box('sclamp2', pipe, 0.1, 0.05, 0.04, (0, -0.03, 2.15), 0.008))
models['stop'] = o

# ---- a round blue sign (no entry for cars; a white bar) on a pipe, and its little white plate underneath
o = [cyl('bpole', pipe, 0.032, 0.032, 2.6, 16)]
o.append(cyl('bdisc', blue, 0.3, 0.3, 0.02, 40, (0, -0.05, 2.35), rot=(X, 0, 0), bevel=0.006))
o.append(cyl('brim', wht, 0.32, 0.32, 0.014, 40, (0, -0.035, 2.35), rot=(X, 0, 0)))
o.append(box('bbar', wht, 0.36, 0.008, 0.09, (0, -0.064, 2.35), 0.004))
o.append(box('bplate', wht, 0.5, 0.015, 0.2, (0, -0.045, 1.9), 0.01))
models['bluesign'] = o

# ---- the manhole cover: a cast iron disc, a raised rim, a pattern of rings and bosses, and a little bit of
# the road's patch round it
iron = M('iron', hexc(0x5a5550), 0.55, 0.6); patch = M('patch', hexc(0x4c4c50), 0.95)
o = [cyl('mbase', iron, 0.32, 0.32, 0.02, 48)]
o.append(torus('mring', iron, 0.31, 0.012, (0, 0, 0.022), seg=48, ring=6))
for R in (0.12, 0.22):
    o.append(torus('mr' + str(R), iron, R, 0.008, (0, 0, 0.022), seg=40, ring=6))
for k in range(16):
    a = k / 16 * 2 * math.pi
    o.append(box('mboss', iron, 0.05, 0.02, 0.01, (math.cos(a) * 0.27, math.sin(a) * 0.27, 0.024), 0.003, rot=(0, 0, a)))
for k in range(8):
    a = k / 8 * 2 * math.pi + 0.2
    o.append(box('mrad', iron, 0.08, 0.012, 0.008, (math.cos(a) * 0.17, math.sin(a) * 0.17, 0.024), 0.003, rot=(0, 0, a)))
o.append(cyl('mpatch', patch, 0.42, 0.42, 0.012, 40))
models['manhole'] = o

# ---- a red post box (the round-topped kind), on a short post
pb = M('postR', hexc(0xc8282a), 0.4, 0.1)
o = [cyl('ppost', blk, 0.05, 0.05, 0.6, 16)]
o.append(box('pbody', pb, 0.46, 0.38, 0.72, (0, 0, 0.95), 0.06, seg=4))
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.23, depth=0.38, location=(0, 0, 1.31), rotation=(X, 0, 0))
c = bpy.context.active_object; c.data.materials.append(pb); [setattr(p, 'use_smooth', True) for p in c.data.polygons]; o.append(c)
o.append(box('pslot', blk, 0.26, 0.02, 0.03, (0, -0.195, 1.15), 0.005))
o.append(box('pplate', wht, 0.2, 0.01, 0.12, (0, -0.195, 0.85), 0.004))
models['postbox'] = o

# ---- an outdoor air-conditioner unit (on the ground by a wall): cream casing, a round fan grille
ac = M('acBody', hexc(0xe6e2d8), 0.55); grill = M('acGrill', hexc(0x6a6a68), 0.5, 0.3)
o = [box('acb', ac, 0.82, 0.3, 0.58, (0, 0, 0.35), 0.03, seg=3)]
o.append(cyl('acfan', grill, 0.22, 0.22, 0.02, 32, (-0.1, -0.15, 0.35), rot=(X, 0, 0)))
for R in (0.08, 0.15, 0.21): o.append(torus('acr', ac, R, 0.008, (-0.1, -0.162, 0.35), rot=(X, 0, 0), seg=32, ring=6))
for k in range(4): o.append(box('acx', ac, 0.42, 0.01, 0.012, (-0.1, -0.163, 0.35), 0.002, rot=(0, k * math.pi / 4, 0)))
o.append(box('acfoot', grill, 0.86, 0.34, 0.06, (0, 0, 0.03), 0.01))
o.append(tube_between('acpipe', wht, (0.35, 0.1, 0.5), (0.35, 0.3, 1.4), 0.03))
models['ac'] = o

export(models, sys.argv[-1])
print('ok', {k: len(v) for k, v in models.items()})
