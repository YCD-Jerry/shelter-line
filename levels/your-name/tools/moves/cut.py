# Cuts the walks, runs and ways of standing the passers-by use out of recorded motion and writes them as one small module,
# shared/places/folkmoves.js.     python3 -I cut.py <folder with the BVH files and Frame_Cuts.csv> <folkmoves.js>
#
# The recordings: 100STYLE by Ian Mason, Sebastian Starke and Taku Komura, https://zenodo.org/records/8127870, CC BY 4.0.
# (fetch.py takes the few files needed out of the archive on the server.) What is changed: a walk is the mean of several of
# the actor's own rounds, made even between left and right and closed to a loop; ways of standing are six seconds, closed to
# a loop; the joints are named as in VRM and turned to axes that lie along the world's.
import sys, csv, json, base64, os, numpy as np

# ---- a BVH file as numbers: names, parents, places at rest, and for every frame the turn of every joint against its parent
def quat(axis, a): q = np.zeros(a.shape + (4,)); q[..., 'xyz'.index(axis)] = np.sin(a / 2); q[..., 3] = np.cos(a / 2); return q
def mul(a, b): ax, ay, az, aw = np.moveaxis(a, -1, 0); bx, by, bz, bw = np.moveaxis(b, -1, 0); return np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
def inv(q): return q * np.array([-1, -1, -1, 1.0])
def rot(q, v): v = np.broadcast_to(v, q.shape[:-1] + (3,)); u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)
def read(path):
    head, motion = open(path).read().split('MOTION', 1); names, par, off, chan, stack, site = [], [], [], [], [], False
    for l in head.split('\n'):
        w = l.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): names.append(w[1]); par.append(stack[-1] if stack else -1); off.append(None); chan.append(None); cur = len(names) - 1
        elif w[0] == 'End': site = True; cur = -1
        elif w[0] == '{': stack.append(cur)
        elif w[0] == '}': stack.pop(); site = False if site else site
        elif w[0] == 'OFFSET' and not site: off[stack[-1]] = [float(x) for x in w[1:4]]
        elif w[0] == 'CHANNELS': chan[stack[-1]] = w[2:]
    L = motion.strip().split('\n'); n = int(L[0].split()[1]); dt = float(L[1].split()[-1]); D = np.array([np.array(x.split(), float) for x in L[2:2 + n]]); Q = np.zeros((n, len(names), 4)); root = np.zeros((n, 3)); k = 0
    for j, c in enumerate(chan):
        q = np.zeros((n, 4)); q[:, 3] = 1
        for name in c:
            v = D[:, k]; k += 1
            if name.endswith('position'):
                if j == 0: root[:, 'XYZ'.index(name[0])] = v
            else: q = mul(q, quat(name[0].lower(), np.radians(v)))
        Q[:, j] = q
    return dict(names=names, par=par, off=np.array(off), dt=dt, Q=Q, root=root)
def places(m):
    G = np.zeros_like(m['Q']); P = np.zeros(m['Q'].shape[:-1] + (3,))
    for j, p in enumerate(m['par']):
        if p < 0: G[:, j] = m['Q'][:, j]; P[:, j] = m['root']
        else: G[:, j] = mul(G[:, p], m['Q'][:, j]); P[:, j] = P[:, p] + rot(G[:, p], m['off'][j])
    return G, P

# ---- the joints under their VRM names: [name, the recording's joints that make it up, parent]
BONES = [('hips', ['Hips'], -1), ('spine', ['Chest', 'Chest2'], 0), ('chest', ['Chest3', 'Chest4'], 1), ('neck', ['Neck'], 2), ('head', ['Head'], 3)]
for s, S in (('left', 'Left'), ('right', 'Right')): k = len(BONES); BONES += [(s + 'Shoulder', [S + 'Collar'], 2), (s + 'UpperArm', [S + 'Shoulder'], k), (s + 'LowerArm', [S + 'Elbow'], k + 1), (s + 'Hand', [S + 'Wrist'], k + 2)]
for s, S in (('left', 'Left'), ('right', 'Right')): k = len(BONES); BONES += [(s + 'UpperLeg', [S + 'Hip'], 0), (s + 'LowerLeg', [S + 'Knee'], k), (s + 'Foot', [S + 'Ankle'], k + 1), (s + 'Toes', [S + 'Toe'], k + 2)]
NAMES = [b[0] for b in BONES]; MIRROR = [NAMES.index(n.replace('left', '#').replace('right', 'left').replace('#', 'right')) for n in NAMES]
HIP = 43.744 + 43.214 + 9.700 + 1.6                    # the actor's hip joint above the ground, in the recording's centimetres
norm = lambda Q: Q / np.linalg.norm(Q, axis=-1, keepdims=True)
def yq(a): q = np.zeros(a.shape + (4,)); q[..., 1] = np.sin(a / 2); q[..., 3] = np.cos(a / 2); return q
def turns(m):
    N = {n: i for i, n in enumerate(m['names'])}; out = []
    for n, src, p in BONES:
        q = m['Q'][:, N[src[0]]]
        for s in src[1:]: q = mul(q, m['Q'][:, N[s]])
        out.append(q)
    return np.stack(out, 1)
def at(X, t): i = np.clip(np.floor(t).astype(int), 0, len(X) - 2); f = (t - i).reshape((-1,) + (1,) * (X.ndim - 1)); return X[i] * (1 - f) + X[i + 1] * f
def align(Q): Q = Q.copy(); s = np.sign((Q[1:] * Q[:-1]).sum(-1)); s[s == 0] = 1; Q[1:] *= np.cumprod(s, 0)[..., None]; return Q
def mean(L): T = np.zeros_like(L[0]); [np.add(T, q * np.where((q * L[0]).sum(-1, keepdims=True) < 0, -1, 1), out=T) for q in L]; return norm(T)
def flip(Q): return Q[..., MIRROR, :] * np.array([1, -1, -1, 1.0])
def smooth(x, n): k = np.hanning(n + 2)[1:-1]; k /= k.sum(); return np.apply_along_axis(lambda c: np.convolve(np.pad(c, (n // 2, n - 1 - n // 2), 'edge'), k, 'valid'), 0, x)

# ---- a walk: every round from one landing of the left foot to the next; the straightest ones near the wanted speed, their mean
def walk(f, n=32, take=4, want=None, even=0.7, turn=0.35):
    m = read(f'{RAW}/{f}.bvh'); s, k = f.split('_'); a, b = int(CUTS[s][k + '_START']), int(CUTS[s][k + '_STOP']); G, P = places(m); H = P[:, 0]; path = smooth(H[:, [0, 2]], 61); v = np.gradient(path, m['dt'], axis=0); sp = np.hypot(v[:, 0], v[:, 1]); d = v / np.maximum(sp, 1e-6)[:, None]
    fw = smooth(((P[:, m['names'].index('LeftAnkle')][:, [0, 2]] - H[:, [0, 2]]) * d).sum(1)[:, None], 7)[:, 0]; hs = [i for i in range(a + 1, b - 1) if fw[i] > fw[i - 1] and fw[i] >= fw[i + 1] and fw[i] > 8]; O = []
    for i, j in zip(hs, hs[1:]):
        if not 30 <= j - i <= 110: continue
        th = np.unwrap(np.arctan2(d[i:j + 1, 0], d[i:j + 1, 1])); L = np.hypot(*(H[j, [0, 2]] - H[i, [0, 2]])) / 100
        if th.max() - th.min() < turn: O.append((i, j, (j - i) * m['dt'], L, L / ((j - i) * m['dt'])))
    O.sort(key=lambda o: -o[4] if want is None else abs(o[4] - want)); O = O[:take]; Q = align(turns(m)); head = np.unwrap(np.arctan2(d[:, 0], d[:, 1])); R, X = [], []
    for i, j, *_ in O:
        t = np.linspace(i, j, n + 1); q = norm(at(Q, t)); h = at(head, t); q[:, 0] = mul(yq(-h), q[:, 0]); r = at(H, t); r2 = r[:, [0, 2]] - at(path, t); c, s = np.cos(h), np.sin(h); x = np.stack([r2[:, 0] * c - r2[:, 1] * s, r[:, 1], r2[:, 0] * s + r2[:, 1] * c], 1) / HIP; x[:, [0, 2]] -= x[:-1, [0, 2]].mean(0); R.append(q); X.append(x)
    q = mean(R); e = mul(inv(q[-1]), q[0]); e *= np.where(e[..., 3:] < 0, -1, 1); w = (np.arange(n + 1) / n)[:, None, None]; q = mul(q, norm(np.array([0, 0, 0, 1.0]) * (1 - w) + e[None] * w)); x = np.mean(X, 0); x += (x[0] - x[-1]) * (np.arange(n + 1) / n)[:, None]; q, x = q[:-1], x[:-1]        # what is left over between the last and the first is spread along the way
    if even: k = n // 2; q2 = np.roll(flip(q), -k, 0); x2 = np.roll(x * np.array([-1, 1, 1]), -k, 0); w = 0.5 * even; q2 *= np.where((q2 * q).sum(-1, keepdims=True) < 0, -1, 1); q = norm(q * (1 - w) + q2 * w); x = x * (1 - w) + x2 * w
    return dict(q=q, x=x, secs=float(np.mean([o[2] for o in O])), far=float(np.mean([o[3] for o in O])) * 100 / HIP, src=f)
# ---- a way of standing: the stretch of six seconds whose end is most like its beginning, the last second melting into it
def stand(f, secs=6.0, n=24):
    m = read(f'{RAW}/{f}.bvh'); s, k = f.split('_'); a, b = int(CUTS[s][k + '_START']), int(CUTS[s][k + '_STOP']); G, P = places(m); Q = align(turns(m)); H = P[:, 0]; w = int(secs / m['dt']); F = int(0.9 / m['dt'])
    best = min(range(a + F, max(a + F + 1, b - w), 6), key=lambda i: (1 - np.abs((Q[i] * Q[i + w]).sum(-1))).sum()); t = np.linspace(best, best + w, n + 1)[:-1]; q = norm(at(Q, t)); x = at(H, t); f0 = rot(q[:, 0], np.array([0, 0, 1.0])); h = np.full(len(t), np.arctan2(f0[:, 0].mean(), f0[:, 2].mean()))
    k = max(2, round(0.9 / secs * n)); q1 = norm(at(Q, t[-k:] - w)); x1 = at(H, t[-k:] - w); g = np.arange(1, k + 1) / (k + 1); g = (g * g * (3 - 2 * g))[:, None]; s = np.where((q1 * q[-k:]).sum(-1, keepdims=True) < 0, -1, 1); q[-k:] = norm(q[-k:] * (1 - g[..., None]) + q1 * s * g[..., None]); x[-k:] = x[-k:] * (1 - g) + x1 * g
    q[:, 0] = mul(yq(-h), q[:, 0]); r = x[:, [0, 2]] - x[:, [0, 2]].mean(0); c, s = np.cos(h[0]), np.sin(h[0]); return dict(q=q, x=np.stack([r[:, 0] * c - r[:, 1] * s, x[:, 1], r[:, 0] * s + r[:, 1] * c], 1) / HIP, secs=secs, far=0.0, src=f)

if __name__ == '__main__':
    RAW, OUT = sys.argv[1:3]; CUTS = {r['STYLE_NAME']: r for r in csv.DictReader(open(f'{RAW}/Frame_Cuts.csv'))}
    C = {'walk': walk('Neutral_FW', want=0.95), 'proud': walk('Proud_FW', want=1.1), 'rush': walk('Rushed_FW', want=2.1), 'pockets': walk('HandsInPockets_FW', want=0.95), 'phone': walk('OnPhoneRight_FW', want=0.95, even=0), 'behind': walk('ArmsBehindBack_FW', want=0.9), 'monk': walk('Monk_FW', want=0.9, turn=0.75), 'old': walk('Old_FW', turn=0.9, even=0.3), 'skip': walk('Skip_FW', take=3, turn=0.6), 'run': walk('Neutral_FR', want=1.8, take=3), 'sprint': walk('Rushed_FR', take=3),
         **{k: stand(f + '_ID') for k, f in {'stand': 'Neutral', 'pocketsStill': 'HandsInPockets', 'phoneStill': 'OnPhoneRight', 'folded': 'ArmsFolded', 'behindStill': 'ArmsBehindBack', 'monkStill': 'Monk', 'akimbo': 'Akimbo', 'lookUp': 'LookUp', 'oldStill': 'Old', 'waving': 'Waving'}.items()}}
    L = []
    for name, c in C.items():
        q = c['q'] * np.where(c['q'][..., 3:] < 0, -1, 1); I = np.round(q[..., :3] * 32767).astype('<i2'); X = np.round(c['x'] * 8192).astype('<i2'); L.append(f"  {name}: [{len(q)}, {c['secs']:.3f}, {c['far']:.4f}, '{base64.b64encode(I.tobytes() + X.tobytes()).decode()}'],        // {c['src']}")
        print(name, c['src'], len(q), round(c['secs'], 2), round(c['far'], 2))
    open(OUT, 'w').write(f"""// How people walk, run and stand: recorded from a real person, so that weight and balance are right. (Only the movement: nobody's
// face or figure is in it.) Written by levels/your-name/tools/moves/cut.py; not to be edited by hand.
//
// The recordings: 100STYLE by Ian Mason, Sebastian Starke and Taku Komura, https://zenodo.org/records/8127870, used under
// CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed: rounds averaged, evened between left and right, closed to
// loops, thinned out, joints renamed.
//
//   clip('walk')  ->  {{ name, n, secs, fps, far, loop, q, x }}
//   q     n x BONES.length x 4 numbers: the turn (x y z w) of each joint against its parent. Every joint's own axes lie along the
//         world's while the body stands in a T, looking to +z, its left hand to +x: VRM's normalized rest pose
//   x     n x 3 numbers: where the hips are (x to the left, y up, z ahead), in hip heights: 1 is standing
//   secs  one round (fps = n / secs; the last frame runs into the first). far: how far one round carries, in hip heights
//   A walk begins as the left foot lands, so two walks can be mixed frame by frame. There is no clip for turning or for coming
//   to a halt: the recordings have none that is clean; mix a walk with a way of standing.
export const BONES = {json.dumps(NAMES)}, PARENT = {json.dumps([b[2] for b in BONES])};
const DATA = {{         // name: [frames, seconds, how far, turns and hips as 16-bit numbers]
""" + '\n'.join(L) + """
};
export const CLIPS = Object.keys(DATA);
const KEPT = {};
export function clip(name) {
  if (KEPT[name]) return KEPT[name]; const d = DATA[name]; if (!d) throw new Error('moves: no ' + name); const [n, secs, far, s] = d, b = Uint8Array.from(atob(s), c => c.charCodeAt(0)), I = new Int16Array(b.buffer), m = BONES.length, q = new Float32Array(n * m * 4), x = new Float32Array(n * 3);
  for (let i = 0; i < n * m; i++) { let w = 1; for (let k = 0; k < 3; k++) { const v = I[i * 3 + k] / 32767; q[i * 4 + k] = v; w -= v * v; } q[i * 4 + 3] = Math.sqrt(Math.max(0, w)); } for (let i = 0; i < n * 3; i++) x[i] = I[n * m * 3 + i] / 8192;
  return KEPT[name] = { name, n, secs, fps: n / secs, far, loop: true, q, x };
}
""")
