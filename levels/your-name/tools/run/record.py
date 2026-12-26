# A recorded run (.bvh) and one clean round out of it: every moment of the round is the mean of all the times it was recorded,
# the other side's half mirrored; near the ends of the recording a moment counts less and less, so the round closes without a seam.
#   python record.py FILE.bvh     how long a round lasts, how somebody runs there (to choose among recordings)
import sys, numpy as np

def about(axis, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a); o, z = np.ones_like(c), np.zeros_like(c)
    return np.moveaxis(np.array({'X': [[o, z, z], [z, c, -s], [z, s, c]], 'Y': [[c, z, s], [z, o, z], [-s, z, c]], 'Z': [[c, -s, z], [s, c, z], [z, z, o]]}[axis]), -1, 0)
def read(path):
    names, parent, off, chan, stack, cur = [], [], [], [], [], None; head, body = open(path).read().split('MOTION')
    for w in (l.split() for l in head.splitlines() if l.split()):
        if w[0] in ('ROOT', 'JOINT', 'End'): names.append(w[1] if w[0] != 'End' else names[stack[-1]] + '_end'); parent.append(stack[-1] if stack else -1); off.append(None); chan.append([]); cur = len(names) - 1
        elif w[0] == '{': stack.append(cur)
        elif w[0] == '}': stack.pop()
        elif w[0] == 'OFFSET': off[cur] = [float(v) for v in w[1:4]]
        elif w[0] == 'CHANNELS': chan[cur] = w[2:]
    M = [l.split() for l in body.splitlines() if l.split()]; dt = float(M[1][2]); D = np.array([[float(v) for v in l] for l in M[2:]]); n = len(D); off = np.array(off); R, P, k = [None] * len(names), [None] * len(names), 0
    for i, c in enumerate(chan):
        r = np.tile(np.eye(3), (n, 1, 1)); t = np.zeros((n, 3)) if any('position' in x for x in c) else np.tile(off[i], (n, 1))
        for x in c:
            if x.endswith('position'): t[:, 'XYZ'.index(x[0])] = D[:, k]
            else: r = r @ about(x[0], D[:, k])
            k += 1
        p = parent[i]; R[i], P[i] = (r, t) if p < 0 else (R[p] @ r, P[p] + np.einsum('nij,nj->ni', R[p], t))
    return dict(names=names, off=off, dt=dt, n=n, R=dict(zip(names, R)), P=dict(zip(names, P)))

# ---- turns as [x, y, z, w]
norm = lambda q: q / np.linalg.norm(q, axis=-1, keepdims=True)
inv = lambda q: q * np.array([-1, -1, -1, 1.0])
def q_of(R):
    d = lambda a, b, c: np.sqrt(np.maximum(0, 1 + a * R[..., 0, 0] + b * R[..., 1, 1] + c * R[..., 2, 2])) / 2
    return norm(np.stack([np.copysign(d(1, -1, -1), R[..., 2, 1] - R[..., 1, 2]), np.copysign(d(-1, 1, -1), R[..., 0, 2] - R[..., 2, 0]), np.copysign(d(-1, -1, 1), R[..., 1, 0] - R[..., 0, 1]), d(1, 1, 1)], -1))
def mul(a, b): x, y, z, w = np.moveaxis(a, -1, 0); X, Y, Z, W = np.moveaxis(b, -1, 0); return np.stack([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z], -1)
def turn(q, v): u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:] * t + np.cross(u, t)

smooth = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
other = lambda k: k.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')
def joints(b): names = [k for k in b['names'] if not k.endswith('_end')]; return names, np.stack([q_of(b['R'][k]) for k in names], 1), np.stack([b['P'][k] for k in names], 1)
def at(A, t): n = len(A); i = np.clip(np.floor(t).astype(int), 0, n - 2); g = (t - i)[(...,) + (None,) * (A.ndim - 1)]; B = A[i + 1]; return A[i] * (1 - g) + (np.where((A[i] * B).sum(-1, keepdims=True) < 0, -B, B) if A.shape[-1] == 4 else B) * g

# The recordings do not agree on how the joints of the trunk are turned when somebody stands: that is read off a recording of the same person standing still, and taken away
TRUNK = ('Hips', 'Spine', 'Spine1', 'Neck', 'Head')
def upright(path): names, Q, X = joints(read(path)); J = {k: i for i, k in enumerate(names)}; l = X[0, J['LeftUpLeg']] - X[0, J['RightUpLeg']]; a = -np.arctan2(-l[2], l[0]) / 2; return {k: inv(mul(np.array([0, np.sin(a), 0, np.cos(a)]), Q[0, J[k]])) for k in TRUNK}

# how many pictures of the recording a round lasts: the shift at which all joints come back nearest to where they were
def period(b, lo=16.0, hi=30.0):
    _, Q, _ = joints(b); n = b['n']; best = (1e9, 0)
    for T in np.arange(lo, min(hi, n - 4), 0.1): t = np.arange(0, n - 1 - T, 0.25); d = 2 * np.degrees(np.arccos(np.clip(np.abs((norm(at(Q, t)) * norm(at(Q, t + T))).sum(-1)), -1, 1))); best = min(best, (float(np.sqrt((d ** 2).mean())), round(float(T), 1)))
    return best[1], best[0]
# mirrored: how much the other side's half counts (0: what is recorded, 1: both sides alike). The round begins where the left foot reaches farthest forward, just before it comes down
def cycle(path, still=None, T=None, N=32, mirrored=0.8, fade=6.0):
    b = read(path); T = T or period(b)[0]; n = b['n']; names, Q, X = joints(b); J = {k: i for i, k in enumerate(names)}; M = [J[other(k)] for k in names]
    for k, q in (upright(still) if still else {}).items(): Q[:, J[k]] = mul(Q[:, J[k]], q)
    # the way it runs, without the sway of a single step: a slow curve through the hips; everything is turned to look along +z
    H = X[:, J['Hips']]; f = np.arange(n); c = [np.polyfit(f, H[:, i], 3) for i in (0, 2)]; way = np.stack([np.polyval(c[0], f), 0 * f, np.polyval(c[1], f)], 1); vx, vz = (np.polyval(np.polyder(k), f) for k in c); a = -np.unwrap(np.arctan2(vx, vz)) / 2; q0 = np.stack([0 * a, np.sin(a), 0 * a, np.cos(a)], -1)[:, None]; Q, X = mul(q0, Q), turn(q0, X - way[:, None])
    reach = np.array([sum(at(X, np.array([s + k * T]))[0, J['LeftFoot'], 2] for k in range(9) if s + k * T <= n - 1) / max(1, sum(s + k * T <= n - 1 for k in range(9))) for s in np.arange(0, T, 0.1)]); start = float(np.argmax(reach) * 0.1)
    u = np.arange(N) / N; SQ, SX, SW, ref = np.zeros((N, len(names), 4)), np.zeros((N, len(names), 3)), np.zeros(N), None
    for m in (0, 1):
        for k in range(-3, 5):
            t = start + (u + k + 0.5 * m) * T; w = np.where((t >= 0) & (t <= n - 1), smooth(t / fade) * smooth((n - 1 - t) / fade), 0) * (mirrored if m else 1)
            if w.max() <= 0: continue
            t = np.clip(t, 0, n - 1); q, x = norm(at(Q, t)), at(X, t)
            if m: q, x = q[:, M] * np.array([1, -1, -1, 1.0]), x[:, M] * np.array([-1, 1, 1.0])
            ref = q.copy() if ref is None else ref; SQ += w[:, None, None] * np.where((q * ref).sum(-1, keepdims=True) < 0, -q, q); SX += w[:, None, None] * x; SW += w
    return dict(J=J, Q=norm(SQ), X=SX / SW[:, None, None] / 100, seconds=T * b['dt'], speed=float(np.hypot(vx, vz).mean() / b['dt'] / 100), leg=float(sum(np.linalg.norm(b['off'][b['names'].index(k)]) for k in ('LeftLeg', 'LeftFoot')) / 100))

if __name__ == '__main__':
    for p in sys.argv[1:]:
        b = read(p); T, off = period(b); c = cycle(p, T=T); X, J = c['X'], c['J']; e = lambda s: 180 - np.degrees(np.arccos(((lambda u, f: (u * f).sum(1) / np.linalg.norm(u, axis=1) / np.linalg.norm(f, axis=1))(X[:, J[s + 'ForeArm']] - X[:, J[s + 'Arm']], X[:, J[s + 'Hand']] - X[:, J[s + 'ForeArm']])))); k = X[:, J['Neck']] - X[:, J['Hips']]
        print(p.split('/')[-1], f"{b['n']} pictures, a round {T} of them = {c['seconds']:.3f} s (it comes back within {off:.1f} degrees), {c['speed']:.2f} m/s, trunk leans {np.degrees(np.arctan2(k[:, 2], k[:, 1])).mean():.1f} degrees, elbows {e('Left').min():.0f} to {e('Left').max():.0f}")
