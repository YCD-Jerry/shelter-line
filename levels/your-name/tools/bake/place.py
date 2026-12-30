"""A place written out by dump.cjs, set up in Blender (three's x, y, z becomes x, -z, y; the way's middle is 0, 0)."""
import json, os, math
import numpy as np, bpy
from mathutils import Matrix, Vector

TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'shared', 'places', 'tex')

class Place:
    def __init__(self, d, origin=None):
        self.d = d; self.s = json.load(open(d + '/scene.json')); w = [q for q in self.s['way']]
        mid = w[len(w) // 2]; self.o = np.array(origin if origin is not None else [self.s['cam']['m'][12], 0, self.s['cam']['m'][14]], float)
        self.G = {g['id']: g for g in self.s['geos']}; self.M = {m['id']: m for m in self.s['mats']}; self.eye = np.array(self.s['cam']['m'][12:15]) - self.o; self.mats = {}
    def arr(self, name, k): return np.fromfile(f'{self.d}/{name}', np.float32).reshape(-1, k).astype(np.float64)
    def geo(self, i):
        g = self.G[i]; A = {k: self.arr(f'g{i}.{k}.f32', v[0]) for k, v in g['at'].items()}
        for k in ('normal', 'position', 'color', 'aMid'):
            if k in A: A[k] = A[k][:, :3]
        n = g['at']['position'][1]
        I = np.fromfile(f'{self.d}/g{i}.index.u32', np.uint32) if g.get('index') else np.arange(n, dtype=np.uint32); a, c = g['draw']; I = I[a:a + c] if c >= 0 else I[a:]; return A, I[:len(I) // 3 * 3].reshape(-1, 3)
    def matrices(self, n, t):
        W = np.array(t['world']).reshape(4, 4).T
        if t.get('count'): return W @ np.fromfile(f'{self.d}/i{n}.f32', np.float32).astype(np.float64).reshape(-1, 4, 4).transpose(0, 2, 1)
        return W[None]

def to_b(P): return np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1)
AX = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]], float)

def mesh_of(name, P, I, mat, uv=None, col=None, smooth=None):
    me = bpy.data.meshes.new(name); me.vertices.add(len(P)); me.vertices.foreach_set('co', to_b(P).astype(np.float32).ravel())
    n = len(I); me.loops.add(n * 3); me.loops.foreach_set('vertex_index', I.astype(np.int32).ravel()); me.polygons.add(n); me.polygons.foreach_set('loop_start', np.arange(0, n * 3, 3, dtype=np.int32))
    if uv is not None: u = me.uv_layers.new(name='uv'); u.uv.foreach_set('vector', uv[I.ravel()][:, :2].astype(np.float32).ravel())
    if col is not None and len(col) == len(P): c = me.color_attributes.new('col', 'FLOAT_COLOR', 'POINT'); q = np.ones((len(P), 4), np.float32); q[:, :3] = np.clip(col[:, :3], 0, 4); c.data.foreach_set('color', q.ravel())
    me.update(calc_edges=True); me.materials.append(mat); return me

_img = {}
def image(p, data=False):
    k = (p, data)
    if k not in _img: im = bpy.data.images.load(p); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; im.alpha_mode = 'CHANNEL_PACKED'; _img[k] = im
    return _img[k]

def material(name, color=(1, 1, 1), vc=False, tex=None, alpha=None, cut=0.46, glow=None, glow_tex=None, rough=0.9, thin=0.0, glow_k=1.0):
    """thin: how much of the light goes through (leaves). glow: emission colour; glow_tex: its picture"""
    m = bpy.data.materials.new(name); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; N.clear(); out = N.new('ShaderNodeOutputMaterial')
    rgb = N.new('ShaderNodeRGB'); rgb.outputs[0].default_value = (*color[:3], 1); c = rgb.outputs[0]
    def mul(a, b): q = N.new('ShaderNodeMix'); q.data_type = 'RGBA'; q.blend_type = 'MULTIPLY'; q.inputs['Factor'].default_value = 1; L.new(a, q.inputs['A']); L.new(b, q.inputs['B']); return q.outputs['Result']
    if vc: v = N.new('ShaderNodeVertexColor'); v.layer_name = 'col'; c = mul(c, v.outputs[0])
    if tex: t = N.new('ShaderNodeTexImage'); t.image = image(tex); c = mul(c, t.outputs[0])
    d = N.new('ShaderNodeBsdfDiffuse'); L.new(c, d.inputs['Color']); sh = d.outputs[0]
    if thin: tr = N.new('ShaderNodeBsdfTranslucent'); w = N.new('ShaderNodeRGB'); w.outputs[0].default_value = (1.3, 1.25, 0.7, 1); L.new(mul(c, w.outputs[0]), tr.inputs['Color']); mx = N.new('ShaderNodeMixShader'); mx.inputs[0].default_value = thin; L.new(sh, mx.inputs[1]); L.new(tr.outputs[0], mx.inputs[2]); sh = mx.outputs[0]
    if glow is not None:
        e = N.new('ShaderNodeEmission'); g = N.new('ShaderNodeRGB'); g.outputs[0].default_value = (*glow[:3], 1); gc = g.outputs[0]; e.inputs['Strength'].default_value = glow_k; e.name = 'lamp'
        if glow_tex: t = N.new('ShaderNodeTexImage'); t.image = image(glow_tex); gc = mul(gc, t.outputs[0])
        L.new(gc, e.inputs['Color']); a = N.new('ShaderNodeAddShader'); L.new(sh, a.inputs[0]); L.new(e.outputs[0], a.inputs[1]); sh = a.outputs[0]
    if alpha:
        t = N.new('ShaderNodeTexImage'); t.image = image(alpha, True); g = N.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = cut; L.new(t.outputs['Alpha'], g.inputs[0]); tp = N.new('ShaderNodeBsdfTransparent'); mx = N.new('ShaderNodeMixShader'); L.new(g.outputs[0], mx.inputs[0]); L.new(tp.outputs[0], mx.inputs[1]); L.new(sh, mx.inputs[2]); sh = mx.outputs[0]
    L.new(sh, out.inputs[0]); m.cycles.emission_sampling = 'FRONT_BACK' if glow is not None else 'NONE'; return m

def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
# a spray on its strip, the way models/leaves.js spreads it in the card (without its turning to the lens)
def leaves(A, grid=(2, 2)):
    p, t, ax, uv, col, mid = A['position'], A['normal'], A['aAxis'][:, :3], A['uv'], A['color'], A['aMid']; q = np.floor(col[:, 2] * 65535 + .5); h = np.floor(q / 256) / 255; roll = ((q % 256) / 255 - .5) * 3
    a = unit(ax); s = unit(np.cross(a, [0, 1, 0]) + [1e-4, 0, 0]); u = np.cross(s, a); s = s * np.cos(roll)[:, None] + u * np.sin(roll)[:, None]; rib = uv[:, 0] < -1
    x = np.mod(uv[:, 0] * grid[0], 1) * 2 - 1; P = p + s * (x * h)[:, None]; P[rib] = p[rib]; return P, uv, col
def needles(A, eye):
    p, t, uv, col = A['position'], unit(A['normal']), A['uv'], A['color']; e = uv[:, 0] > .5; qx = np.mod(uv[:, 0] * 4, 1) * 2 - 1; qy = np.mod(uv[:, 1] * 2, 1) * 2 - 1; h = col[:, 2] * 2
    v = unit(eye - p); s = unit(np.cross(t, v) + [1e-4, 0, 0]); u = np.cross(v, s); return p + (s * qx[:, None] + np.where(e[:, None], u * qy[:, None], 0)) * h[:, None], uv, col
# a tuft of grass on a picture: it stands and turns toward us
def tufts(A):
    p, uv, mid = A['position'], A['uv'], A['aMid']; return p, uv, A['color']

def sunk(c): return tuple(max(0, v) for v in c)
