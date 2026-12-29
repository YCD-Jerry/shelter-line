"""Makes the Blender scene out of a Place: every thing with the material that comes nearest to what the game's shader draws."""
import os, math, sys
import numpy as np, bpy
from mathutils import Matrix
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from place import Place, TEX, AX, mesh_of, material, image, leaves, needles, to_b, unit
import subprocess

def png(name):           # Blender reads webp, but not always its alpha: a png beside it in the scratch folder
    from PIL import Image
    p = f'/tmp/bl/tex_{name}.png'
    if not os.path.exists(p): Image.open(os.path.join(TEX, name + '.webp')).save(p)
    return p

def build(P, skip=('meadow', 'verge', 'higanbana', 'nokongiku', 'wires', 'water', 'woods'), lamp_k=1.0, grass=False):
    C = bpy.context.scene.collection; made = {}; lamps = []
    for n, t in enumerate(P.s['things']):
        m = P.M[t['mat']]; key = m['key']; top = t['top'].split(',')[0]
        if m['type'] in ('SpriteMaterial', 'PointsMaterial') or any(top.startswith(s) or t['name'].startswith(s) for s in skip) or m['clear'] or 'shade' in t['name'] or t['name'].startswith('the way'): continue
        k = (t['geo'], t['mat'])
        if k not in made:
            A, I = P.geo(t['geo']); p, uv, col = A['position'], A.get('uv'), A.get('color'); base = m['color'] or (1, 1, 1); mk = f"m{m['id']}"; M = P.mats.get(mk)
            if len(I) == 0: made[k] = None; continue
            if 'spray' in key and 'aMid' in A:
                p, uv, _ = leaves(A); dye = np.repeat(np.clip(0.75 + 0.5 * (col[:, 1:2] - .5) + 0.25 * (col[:, 0:1] - .5), .4, 1.3), 3, 1); col = dye * [1, 1, 1]
                if not M: M = material(mk, (0.10 * base[0], 0.21 * base[1], 0.045 * base[2]), vc=True, alpha=png('broad'), cut=.46, thin=.35)
            elif key.startswith('needles') and 'normal' in A and col is not None:
                p, uv, _ = needles(A, P.eye); col = None
                if not M: M = material(mk, (0.03, 0.12, 0.06), alpha=png('needles'), cut=.46, thin=.12)
            elif 'fire' in ((t['name'] or '') + (t['top'] or '')) and m['type'] == 'ShaderMaterial':
                col = None
                if not M: M = material(mk, (0, 0, 0), glow=(1.0, .42, .12), glow_k=5)
            elif m['type'] == 'ShaderMaterial':
                col = A['aC'][:, :3] if 'aC' in A else None
                if not M: M = material(mk, (.05, .12, .05) if col is None else (1, 1, 1), vc=col is not None)
            elif 'sward' in key:
                if not M: M = material(mk, (0.075, 0.15, 0.03))
                col = None
            elif 'old road' in key:
                if not M: M = material(mk, base)
                col = None
            elif 'panes' in key or 'pane' in key:
                if not M: M = material(mk, base, vc=col is not None, tex=f"{P.d}/pic{m['map']}.png" if m['map'] is not None else None, glow=(m['emissive'] if m['emissive'] and sum(m['emissive']) > .02 else None), glow_tex=f"{P.d}/pic{m['glow']}.png" if m['glow'] is not None else None, glow_k=lamp_k)
            else:
                e = m['emissive'] if m['emissive'] and sum(m['emissive']) > .02 else None; b = m['type'] == 'MeshBasicMaterial'; pic = f"{P.d}/pic{m['map']}.png" if m['map'] is not None else None
                if not M: M = material(mk, (0, 0, 0) if b else base, vc=m['vc'] and col is not None and not b, tex=None if b else pic, glow=(tuple(base) if b else e), glow_tex=(f"{P.d}/pic{m['glow']}.png" if m['glow'] is not None else None), glow_k=lamp_k)
                if not m['vc'] or b: col = None
            P.mats[mk] = M; made[k] = mesh_of(f"g{t['geo']}_{m['id']}", p, I, M, uv, col)
        me = made[k]
        if me is None: continue
        for W in P.matrices(n, t):
            W = W.astype(float); W[:3, 3] -= P.o; o = bpy.data.objects.new((t['top'] or t['name'] or 'x')[:30], me); o.matrix_world = Matrix((AX @ W @ np.linalg.inv(AX)).tolist()); o['cast'] = 1 if t.get('cast', True) else 0; C.objects.link(o)
    return P

def light(P, sun=1.0, sky=1.0):
    s, h = P.s['sun'], P.s['hemi']; d = np.array(s['from']) - np.array(s['to']); L = bpy.data.lights.new('sun', 'SUN'); L.energy = s['k'] * sun; L.color = s['color'][:3]; L.angle = math.radians(1.2); o = bpy.data.objects.new('sun', L); bpy.context.scene.collection.objects.link(o)
    b = to_b(d[None])[0]; o.rotation_mode = 'QUATERNION'; from mathutils import Vector; o.rotation_quaternion = Vector(b.tolist()).to_track_quat('Z', 'Y')
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; N, K = w.node_tree.nodes, w.node_tree.links; bg = N['Background']; g = N.new('ShaderNodeNewGeometry'); x = N.new('ShaderNodeSeparateXYZ'); K.new(g.outputs['Incoming'], x.inputs[0]); r = N.new('ShaderNodeMapRange'); K.new(x.outputs['Z'], r.inputs['Value']); r.inputs['From Min'].default_value = 1; r.inputs['From Max'].default_value = -1
    mx = N.new('ShaderNodeMix'); mx.data_type = 'RGBA'; K.new(r.outputs[0], mx.inputs['Factor']); mx.inputs['A'].default_value = (*h['ground'], 1); mx.inputs['B'].default_value = (*h['sky'], 1); K.new(mx.outputs['Result'], bg.inputs['Color']); bg.inputs['Strength'].default_value = h['k'] * sky / math.pi * 1.0; return o

def camera(P, res=(1920, 1080)):
    c = P.s['cam']; cam = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', cam); bpy.context.scene.collection.objects.link(o); W = np.array(c['m']).reshape(4, 4).T; W[:3, 3] -= P.o; o.matrix_world = Matrix((AX @ W).tolist()); cam.sensor_fit = 'VERTICAL'; cam.angle_y = math.radians(c['fov']); cam.clip_end = 3000; s = bpy.context.scene; s.camera = o; s.render.resolution_x, s.render.resolution_y = res; return o

def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.view_settings.view_transform = 'Standard'; s.render.threads_mode = 'AUTO'; return s
