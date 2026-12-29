# Boulders sculpted in Blender: field stones with broken faces, split joints, weathered edges and the shade that sits in their hollows.
#   python tools/bake/stones.py --out shared/models/boulders.js [--look /tmp/stones.png]      (the same bpy as bake.py)
# Every stone is worked at 160 000 triangles, then thinned to about 700; the shade (how much sky each spot sees, with the ground under
# the stone) and the worn, pale edges are worked out on the fine one and kept as the colour of the corners.
import bpy, bmesh, sys, math, base64, argparse, numpy as np
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
a = argparse.ArgumentParser(); a.add_argument('--out', required=True); a.add_argument('--look'); a.add_argument('--faces', type=int, default=700); A = a.parse_args(sys.argv[1:] if '--' not in sys.argv else sys.argv[sys.argv.index('--') + 1:])
# seed, how wide / high / deep, how many broken faces, how rounded (small: sharp), joints, how strongly the beds stand out
STONES = [(3, 1.22, 0.80, 0.98, 11, 0.055, 2, 0.020), (11, 1.05, 0.96, 0.92, 9, 0.075, 1, 0.012), (19, 1.35, 0.62, 1.02, 10, 0.05, 2, 0.030), (27, 0.98, 1.08, 0.86, 12, 0.045, 3, 0.016)]
def fbm(p, f, n, s): return sum(noise.noise(p * (f * 2 ** i) + Vector((s, s * 1.7, i * 9.1))) / 2 ** i for i in range(n))
out = []
for seed, W, H, D, NF, soft, NJ, beds in STONES:
    r = np.random.default_rng(seed); bpy.ops.wm.read_factory_settings(use_empty=True); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=7, radius=1.0)
    N = []; 
    for i in range(NF): y = 1 - 2 * (i + 0.5) / NF; q = math.sqrt(1 - y * y); t = i * 2.39996 + r.random() * 1.1; N.append((np.array([math.cos(t) * q, math.sin(t) * q, y * 0.95 + (r.random() - 0.5) * 0.35]), 0.66 + r.random() * 0.30))
    N.append((np.array([0.12, 0.05, 1.0]), 0.74 + r.random() * 0.1)); nn = np.array([n / np.linalg.norm(n) for n, _ in N]); dd = np.array([d for _, d in N])
    J = [(Vector((math.cos(t), math.sin(t), (r.random() - 0.5) * 0.7)).normalized(), (r.random() - 0.5) * 0.7, 0.03 + r.random() * 0.03) for t in r.random(NJ) * 6.283]
    v = np.array([x.co[:] for x in bm.verts]); v /= np.linalg.norm(v, axis=1)[:, None]; dots = np.maximum(v @ nn.T, 1e-3); R = dd / dots; k = soft; m = R.min(axis=1); rad = m - k * np.log(np.exp(-(R - m[:, None]) / k).sum(axis=1)) + k * 0.6; rad = np.minimum(rad, 1.15)
    for i, x in enumerate(bm.verts):
        p = Vector(v[i]) * float(rad[i]); s = seed * 3.3; e = 0.055 * fbm(p, 1.3, 3, s) + 0.020 * fbm(p, 5.0, 3, s + 5) + 0.012 * abs(noise.noise(p * 9 + Vector((s, 0, 0))))
        z = p.z * 7 + 1.6 * noise.noise(p * 1.4 + Vector((0, s, 0))); e += beds * (abs((z % 1) - 0.5) * 2 - 0.5)      # beds: thin ledges round the stone
        for n, o, w in J: q = abs(p.dot(n) - o + 0.07 * fbm(p, 2.2, 2, s + 9)); e -= 0.085 * math.exp(-(q / w) ** 2)      # joints: clefts that run right through
        chip = noise.voronoi(p * 3.1 + Vector((s, s, s)))[0]; e -= 0.030 * max(0.0, 0.32 - chip[0]) / 0.32 * (0.4 + max(0, noise.noise(p * 1.1)))
        q = p * (1 + e / max(0.4, p.length)); x.co = Vector((q.x * W, q.y * D, max(q.z * H, -0.52 * H)))
    me = bpy.data.meshes.new('hi'); bm.normal_update(); bm.to_mesh(me); hi = BVHTree.FromBMesh(bm); bm.verts.ensure_lookup_table(); co = np.array([x.co[:] for x in bm.verts]); no = np.array([x.normal[:] for x in bm.verts])
    # how far a corner stands out over its neighbourhood: edges are worn pale, hollows hold dirt
    lap = np.zeros(len(co)); near = [[e.other_vert(x).index for e in x.link_edges] for x in bm.verts]; sm = co.copy()
    for _ in range(14): sm = np.array([sm[n].mean(axis=0) for n in near])
    lap = ((co - sm) * no).sum(axis=1); bm.free()
    ob = bpy.data.objects.new('stone', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; d = ob.modifiers.new('thin', 'DECIMATE'); d.ratio = A.faces / len(me.polygons); lo = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); lo.calc_loop_triangles()
    P = np.array([x.co[:] for x in lo.vertices]); T = np.array([t.vertices[:] for t in lo.loop_triangles]); ks = np.argmin(((P[:, None, :] - co[None, ::1, :]) ** 2).sum(axis=2), axis=1) if len(P) * len(co) < 9e7 else np.array([np.argmin(((p - co) ** 2).sum(axis=1)) for p in P])
    g = r.random((160, 2)); C = []; base = P[:, 2].min(); Nn = np.array([no[max(0, i)] for i in ks]); 
    for p, n in zip(P, Nn):
        n = Vector(n); t = n.orthogonal().normalized(); b = n.cross(t); o = Vector(p) + n * 0.03; free = 0.0
        for u, w in g:
            ph = u * 6.2832; s = math.sqrt(w); d3 = t * (math.cos(ph) * s) + b * (math.sin(ph) * s) + n * math.sqrt(1 - w); hit = hi.ray_cast(o, d3)[0]
            free += 0 if hit else (1.0 if d3.z > 0 else 0.42 * min(1, (o.z - base - 0.12) / 0.8 + 0.25) if d3.z < -0.02 else 0.8)
        C.append(free / len(g))
    C = np.array(C); E = np.clip(lap[ks] / 0.02, -1, 1); C = np.clip(C, 0, 1) ** 0.75 * (1 + 0.20 * np.maximum(E, 0) - 0.34 * np.maximum(-E, 0)); C = np.clip(C * 1.02, 0.16, 1.12)
    # (Blender's z is up; the game's y)
    G = np.stack([P[:, 0], P[:, 2], -P[:, 1]], axis=1); big = float(np.abs(G).max()); q = np.round(G / big * 32000).astype('<i2'); c = np.round(C / 1.12 * 255).astype('u1'); ix = T.astype('<u2'); print(seed, len(P), len(T), 'c', round(float(C.min()), 2), round(float(C.mean()), 2), round(float(C.max()), 2))
    out.append([big, len(P), base64.b64encode(q.tobytes()).decode(), base64.b64encode(c.tobytes()).decode(), base64.b64encode(ix.tobytes()).decode()])
open(A.out, 'w').write('// Four boulders sculpted in Blender: made by tools/bake/stones.py, do not edit. Each: how big, corners (x y z), the shade in their hollows, faces.\n// sculpted() in rocks.js reads them.\nexport const BOULDERS = ' + repr([[round(b, 5), p, c, x] for b, _, p, c, x in out]).replace("'", '"') + ';\n')
