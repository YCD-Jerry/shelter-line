"""The light of a place, worked out by Blender (Cycles) for a grid of points in the air: how much of the sky each of them
sees, what its lamps and lit windows give it, and what the sun gives back from walls and ground. From every side, as the first
two bands of spherical harmonics. The game's shared finish asks this grid for every dot it draws (engine/light.js).

    /tmp/bl/bin/python bake.py --dir /tmp/lane --from 359 --to 368 --out lane.npz [--cell 1.25] [--spp 96]

The place's lamps and the sun stay the game's own: here is only what each would give at strength 1."""
import sys, os, json, math, time, argparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from setup import *
from mathutils.bvhtree import BVHTree
from mathutils import Vector

a = argparse.ArgumentParser(); [a.add_argument(k, **v) for k, v in {'--dir': {}, '--from': dict(type=float, dest='b0'), '--to': dict(type=float, dest='b1'), '--out': {}, '--cell': dict(type=float, default=1.25), '--spp': dict(type=int, default=96), '--side': dict(type=float, default=27), '--ahead': dict(type=float, default=38), '--back': dict(type=float, default=10), '--low': dict(type=float, default=-4), '--high': dict(type=float, default=13.5), '--layer': dict(type=float, default=1.25)}.items()]
a.add_argument('--room', action='store_true'); o = a.parse_args(); t0 = time.time(); say = lambda *q: print(f'{time.time() - t0:6.1f}s', *q, flush=True)
s = fresh(); P = Place(o.dir); build(P); say('built', len(bpy.data.objects), 'things')

# ---- the box: along the way, in three's x, z (relative to P.o)
W = np.array([[x, z] for b, x, y, z in P.s['way'] if o.b0 - 1 <= b <= o.b1 + 2]) - P.o[[0, 2]]; f = W[-1] - W[0]; f /= np.linalg.norm(f); r = np.array([-f[1], f[0]]); u, v = W @ f, W @ r
lo = np.array([u.min() - o.back, v.min() - o.side]); hi = np.array([u.max() + o.ahead, v.max() + o.side]); n = np.maximum(2, np.ceil((hi - lo) / o.cell).astype(int) + 1); ny = int(round((o.high - o.low) / o.layer)) + 1; y0 = float(np.median([q[2] for q in P.s['way'] if o.b0 <= q[0] <= o.b1])); say('grid', n[0], n[1], ny, '=', n[0] * n[1] * ny)
iu, iv, iy = np.meshgrid(np.arange(n[0]), np.arange(n[1]), np.arange(ny), indexing='ij'); q = np.stack([iu, iv], -1).reshape(-1, 2) * o.cell + lo; X = q[:, :1] * f + q[:, 1:] * r; pts = np.stack([X[:, 0], iy.ravel() * o.layer + o.low + y0, X[:, 1]], 1); N = len(pts)

# ---- which of the points stand in something: those are moved out of it, or filled in from their neighbours afterwards
dg = bpy.context.evaluated_depsgraph_get(); V, F, at = [], [], 0
for ob in bpy.context.scene.objects:
    if ob.type != 'MESH' or any(k in ob.name for k in ('tree', 'sugi', 'pot', 'woods', 'wild')): continue
    me = ob.data; p = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', p); m = np.array(ob.matrix_world); p = p.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]; i = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', i); V.append(p); F.append(i.reshape(-1, 3) + at); at += len(p)
V, F = np.concatenate(V), np.concatenate(F); tree = BVHTree.FromPolygons(V.tolist(), F.tolist(), all_triangles=True); say('tree of', len(F), 'triangles')
B = to_b(pts); ok = np.ones(N, bool); DIR = [Vector(d) for d in ((0, 0, 1), (0, 0, -1), (1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0))]
for i in range(N):
    p = Vector(B[i].tolist()); near = tree.find_nearest(p, 0.45)
    if near[0] is not None:
        d = p - near[0]; k = near[1] if d.dot(near[1]) >= 0 or d.length > .3 else near[1]; B[i] = (near[0] + (d.normalized() if d.length > .05 and d.dot(near[1]) > 0 else near[1]) * 0.42)[:]; p = Vector(B[i].tolist())
    hit = [tree.ray_cast(p, d, 60 if j == 0 else 9) for j, d in enumerate(DIR)]; back = sum(h[0] is not None and h[1].dot(DIR[j]) > 0 for j, h in enumerate(hit)); shut = sum(h[0] is not None for h in hit)
    if hit[0][0] is not None and hit[0][1].dot(DIR[0]) > 0 and hit[1][0] is None or back >= 4 or shut == 6: ok[i] = False
say('outside', int(ok.sum()), 'of', N)

# ---- one dot of a picture for every point and side
AXES = np.array([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], float); which = np.nonzero(ok)[0]; M = len(which) * 6; w = int(math.ceil(math.sqrt(M))); h = int(math.ceil(M / w)); e = 0.004
c = np.repeat(B[which], 6, 0); d = np.tile(AXES, (len(which), 1)); t1 = np.where(np.abs(d[:, 2:3]) > .5, [[1., 0, 0]], [[0, 0, 1.]]); t1 = t1 - d * (t1 * d).sum(1, keepdims=True); t2 = np.cross(d, t1); Q = np.stack([c - t1 * e - t2 * e, c + t1 * e - t2 * e, c + t1 * e + t2 * e, c - t1 * e + t2 * e], 1).reshape(-1, 3); ix = np.arange(M); tx, ty = ix % w, ix // w
uv = np.stack([np.stack([tx / w, ty / h], 1), np.stack([(tx + 1) / w, ty / h], 1), np.stack([(tx + 1) / w, (ty + 1) / h], 1), np.stack([tx / w, (ty + 1) / h], 1)], 1).reshape(-1, 2)
me = bpy.data.meshes.new('probes'); me.vertices.add(M * 4); me.vertices.foreach_set('co', Q.astype(np.float32).ravel()); me.loops.add(M * 4); me.loops.foreach_set('vertex_index', np.arange(M * 4, dtype=np.int32)); me.polygons.add(M); me.polygons.foreach_set('loop_start', np.arange(0, M * 4, 4, dtype=np.int32)); ul = me.uv_layers.new(name='uv'); ul.uv.foreach_set('vector', uv.astype(np.float32).ravel()); me.update(calc_edges=True)
mt = bpy.data.materials.new('probe'); mt.use_nodes = True; Nn, L = mt.node_tree.nodes, mt.node_tree.links; Nn.clear(); df = Nn.new('ShaderNodeBsdfDiffuse'); df.inputs['Color'].default_value = (1, 1, 1, 1); ou = Nn.new('ShaderNodeOutputMaterial'); L.new(df.outputs[0], ou.inputs[0]); im = bpy.data.images.new('grid', w, h, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; ti = Nn.new('ShaderNodeTexImage'); ti.image = im; Nn.active = ti; me.materials.append(mt); ob = bpy.data.objects.new('probes', me); bpy.context.scene.collection.objects.link(ob)
for k in ('visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter', 'visible_shadow'): setattr(ob, k, False)
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
s.cycles.max_bounces = 3; s.cycles.diffuse_bounces = 3; s.cycles.transparent_max_bounces = 10; s.cycles.use_denoising = False; s.cycles.sample_clamp_indirect = 6; s.render.bake.margin = 0; s.render.bake.use_clear = True; s.render.bake.use_pass_color = False
sun = light(P); sun.data.energy = math.pi; sun.data.color = (1, 1, 1); sun.data.angle = math.radians(6); bg = s.world.node_tree.nodes['Background']; mx = [q for q in s.world.node_tree.nodes if q.type == 'MIX'][0]; mx.inputs['A'].default_value = (.35, .35, .35, 1); mx.inputs['B'].default_value = (1, 1, 1, 1); glows = [q for m in bpy.data.materials if m.use_nodes for q in m.node_tree.nodes if q.type == 'EMISSION' and q.name.startswith('lamp')]; k0 = [g.inputs['Strength'].default_value for g in glows]
def run(what, sky, lamp, su, direct=True, spp=o.spp):
    bg.inputs['Strength'].default_value = sky; sun.hide_render = not su
    for g, k in zip(glows, k0): g.inputs['Strength'].default_value = k * lamp
    s.cycles.samples = spp; bk = s.render.bake; bk.use_pass_direct = direct; bk.use_pass_indirect = True; bpy.ops.object.bake(type='DIFFUSE', pass_filter=({'DIRECT', 'INDIRECT'} if direct else {'INDIRECT'})); px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); say(what, 'mean', px.reshape(-1, 4)[:M, :3].mean(0)); return px.reshape(-1, 4)[:M, :3].reshape(-1, 6, 3).copy()
out = {}
# (Blender's sides are +x -x +y -y +z -z; in three's measure +x -x -z +z +y -y)
for what, args in (('sky', (1, 0, False)), ('lamp', (0, 1, False)), ('sun', (0, 0, True, False))):
    if what == 'sun' and not o.room:                      # (hills and far houses that throw no shadow in the game must not stand before the sun here either)
        for ob in bpy.context.scene.objects:
            if ob.type == 'MESH' and ob.get('cast', 1) == 0: ob.visible_shadow = False
    E = run(what, *args); full = np.zeros((N, 6, 3), np.float32); full[which] = E; out[what] = full.reshape(n[0], n[1], ny, 6, 3)
np.savez_compressed(o.out, **{k: v.astype(np.float16) for k, v in out.items()}, ok=ok.reshape(n[0], n[1], ny), meta=json.dumps({'o': P.o.tolist(), 'f': f.tolist(), 'r': r.tolist(), 'lo': lo.tolist(), 'y0': y0 + o.low, 'cell': o.cell, 'layer': o.layer, 'n': [int(n[0]), int(n[1]), ny], 'place': P.s['place'], 'sun': (np.array(P.s['sun']['color'][:3]) * P.s['sun']['k'] / math.pi).tolist()})); say('written', os.path.getsize(o.out) // 1024, 'KB')
