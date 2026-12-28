#!/usr/bin/env python3
"""Turns clips of the Universal Animation Library (Quaternius, CC0 1.0) into shared/places/moves.js.

    python3 -I tools/motion.py AnimationLibrary_Godot_Standard.glb shared/places/moves.js

The library: https://opengameart.org/content/universal-animation-library (free "Standard" zip, no login). The zip is not in the repo.
The file it writes says for every clip and frame how each bone is turned, against its parent, from the T-pose: all bones lie
parallel to the axes there, the figure looks along +z, its left hand toward +x (the "normalized" bones of VRM 1.0). The hips'
place is divided by the hips' height. So a clip fits a body of any measures."""
import base64, json, struct, sys
import numpy as np

CLIPS = {'walk': 'Walk_Loop', 'stroll': 'Walk_Formal_Loop', 'jog': 'Jog_Fwd_Loop', 'sprint': 'Sprint_Loop', 'idle': 'Idle_Loop'}
FPS = 30
# VRM's name: [the library's bone, parent, a bone further along it or the way it lies in the T-pose]
BONES = {'hips': ('hips', None), 'spine': ('spine.001', 'hips'), 'chest': ('spine.002', 'spine'), 'upperChest': ('spine.003', 'chest'), 'neck': ('neck', 'upperChest'), 'head': ('head', 'neck')}
for side, s in (('left', 'L'), ('right', 'R')):
    BONES |= {f'{side}Shoulder': (f'shoulder.{s}', 'upperChest'), f'{side}UpperArm': (f'upper_arm.{s}', f'{side}Shoulder'), f'{side}LowerArm': (f'forearm.{s}', f'{side}UpperArm'), f'{side}Hand': (f'hand.{s}', f'{side}LowerArm'),
              f'{side}UpperLeg': (f'thigh.{s}', 'hips'), f'{side}LowerLeg': (f'shin.{s}', f'{side}UpperLeg'), f'{side}Foot': (f'foot.{s}', f'{side}LowerLeg'), f'{side}Toes': (f'toe.{s}', f'{side}Foot')}
LIES = {'UpperArm': ('forearm', 'x'), 'LowerArm': ('hand', 'x'), 'Hand': ('f_middle.03', 'x'), 'UpperLeg': ('shin', 'y'), 'LowerLeg': ('foot', 'y')}

raw = open(sys.argv[1], 'rb').read(); size = struct.unpack('<I', raw[12:16])[0]; doc = json.loads(raw[20:20 + size]); body = raw[28 + size:]
KIND = {5126: np.float32, 5123: np.uint16, 5121: np.uint8, 5125: np.uint32}; WIDE = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
nodes = doc['nodes']; parent = {c: i for i, x in enumerate(nodes) for c in x.get('children', [])}; index = {x.get('name'): i for i, x in enumerate(nodes)}

def numbers(i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]; w = WIDE[a['type']]
    return np.frombuffer(body, KIND[a['componentType']], a['count'] * w, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, w).astype(float)
def mul(a, b):
    x, y, z, w = np.moveaxis(a, -1, 0); X, Y, Z, W = np.moveaxis(b, -1, 0)
    return np.stack([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z], -1)
def turn(q, v): u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)
inv = lambda q: q * np.array([-1, -1, -1, 1.0])
def between(a, b): q = np.append(np.cross(a, b), 1 + a @ b); return q / np.linalg.norm(q)

def pose(clip, times):
    """every bone's turn and place in the world at these seconds"""
    anim = next(a for a in doc['animations'] if a['name'] == clip); local = {}
    for ch in anim['channels']:
        s = anim['samplers'][ch['sampler']]; t = numbers(s['input'])[:, 0]; v = numbers(s['output']); path = ch['target']['path']
        i = np.clip(np.searchsorted(t, times, side='right') - 1, 0, max(0, len(t) - 2)); j = np.minimum(i + 1, len(t) - 1); f = np.clip((times - t[i]) / np.maximum(1e-9, t[j] - t[i]), 0, 1)[:, None]; a, b = v[i], v[j]
        if path == 'rotation': b = np.where((a * b).sum(-1, keepdims=True) < 0, -b, b)
        r = a * (1 - f) + b * f; local[ch['target']['node'], path] = r / np.linalg.norm(r, axis=-1, keepdims=True) if path == 'rotation' else r
    world = {}
    def of(i):
        if i not in world:
            x = nodes[i]; own = lambda k, d: local.get((i, k), np.tile(np.array(x.get(k, d), float), (len(times), 1))); T, R = own('translation', [0, 0, 0]), own('rotation', [0, 0, 0, 1])
            if i in parent: q, p = of(parent[i]); T = p + turn(q, T); R = mul(q, R)
            world[i] = R, T
        return world[i]
    return {k: of(index['DEF-' + b]) for k, (b, _) in BONES.items()} | {'DEF-' + k: of(index['DEF-' + k]) for k in ('f_middle.03.L', 'f_middle.03.R')}

still = pose('A_TPose', np.array([0.0])); height = still['leftUpperLeg'][1][0, 1]; axis = {}
for k in BONES:       # an arm of the library's T-pose is not quite level: this says by how much
    q = np.array([0, 0, 0, 1.0])
    for part, (to, ax) in LIES.items():
        for side, s in (('left', 'L'), ('right', 'R')):
            if k == side + part: d = pose('A_TPose', np.array([0.0])); end = next(d[n][1][0] for n, (b, _) in [*BONES.items(), *((f'DEF-{to}.{s}', (f'{to}.{s}', None)),)] if b == f'{to}.{s}'); v = end - still[k][1][0]; v /= np.linalg.norm(v); q = between(np.array([1.0 if side == 'left' else -1.0, 0, 0]) if ax == 'x' else np.array([0, -1.0, 0]), v)
    axis[k] = q
out = {}
for name, clip in CLIPS.items():
    anim = next(a for a in doc['animations'] if a['name'] == clip); long = max(doc['accessors'][s['input']]['max'][0] for s in anim['samplers']); n = round(long * FPS); W = pose(clip, np.arange(n) / n * long)
    R = {k: mul(mul(W[k][0], inv(still[k][0])), axis[k]) for k in BONES}; rows = []
    for k, (_, up) in BONES.items():
        q = mul(inv(R[up]), R[k]) if up else R[k]
        for i in range(1, n):
            if q[i] @ q[i - 1] < 0: q[i] *= -1
        rows.append(q)
    hips = W['hips'][1] - still['hips'][1]; hips[:, 1] += 0; hips = hips / height
    # how far it gets: the foot that stands goes backward under the body
    way = 0
    for i in range(n):
        side = min(('leftFoot', 'rightFoot'), key=lambda s: W[s][1][i, 1] + W[s][1][(i + 1) % n, 1]); way += max(0, W[side][1][i, 2] - W[side][1][(i + 1) % n, 2])
    data = np.round(np.clip(np.concatenate(rows, 1), -1, 1) * 32767).astype('<i2').tobytes(); place = np.round(hips * 32767).astype('<i2').tobytes()
    out[name] = {'seconds': round(float(long), 3), 'frames': n, 'way': round(float(way / height), 3), 'turns': base64.b64encode(data).decode(), 'hips': base64.b64encode(place).decode()}; print(name, n, 'frames', round(way / height, 2), 'hips high per round')
head = '''// Walking, running, standing: made by tools/motion.py out of the Universal Animation Library by Quaternius (CC0 1.0, public
// domain; https://opengameart.org/content/universal-animation-library). Don't write in here by hand.
// Every clip goes round. turns: for each frame, each of BONES against its parent as x y z w (16 bits, 1 = 32767), from the T-pose
// with all bones parallel to the axes, looking along +z, the left hand toward +x. hips: their place, in hip heights. way: hip heights per round
'''
open(sys.argv[2], 'w').write(head + 'export const BONES = ' + json.dumps(list(BONES)) + ';\nexport const PARENT = ' + json.dumps([list(BONES).index(p) if p else -1 for _, p in BONES.values()]) + ';\nexport const CLIPS = {\n' + ''.join(f'  {k}: {json.dumps(v)},\n' for k, v in out.items()) + '};\n')
