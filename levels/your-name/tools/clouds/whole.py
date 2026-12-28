# Which cloud of the broken layer comes when. As the sky fills, whole clouds come, one after the other, in ten steps; never a piece of one,
# or the sky would be full of torn paper. pack.py asks for turns(P): a picture that is the same all over one cloud, 1 - (step - 0.5) / 10,
# and where the crumbs lie that are left out for good.
# clouds.js reads it, skies.js rounds what a light asks for to the same ten steps.
import numpy as np

AROUND, TOP, HIGH = 120, 63, 60          # the picture: degrees round, its upper edge, how many degrees high
# clouds whose step was chosen by eye: (degrees round, degrees up): step
CHOSEN = {(82, 30): 7, (104, 32): 6, (16, 45): 8, (81, 51): 8, (104, 50): 8, (53, 32): 7, (108, 20): 3, (118, 25): 4}


def shift(m, dy, dx, empty):
    """the picture moved by dy, dx: round the sky it closes, up and down it does not"""
    m = np.roll(m, dx, 1); o = np.full_like(m, empty)
    if dy > 0: o[dy:] = m[:-dy]
    elif dy < 0: o[:dy] = m[-dy:]
    else: return m
    return o


def grow(m, n):
    for i in range(n):
        o = m | shift(m, 0, 1, False) | shift(m, 0, -1, False) | shift(m, 1, 0, False) | shift(m, -1, 0, False)
        if i % 2: o |= shift(m, 1, 1, False) | shift(m, 1, -1, False) | shift(m, -1, 1, False) | shift(m, -1, -1, False)
        m = o
    return m


def away(edge, far):
    """how many places each place lies from the nearest one in edge, up to far"""
    d = np.where(edge, 0.0, 99.0)
    for _ in range(far):
        d = np.minimum.reduce([d] + [shift(d, y, x, 99.0) + (1.4 if x and y else 1) for y in (-1, 0, 1) for x in (-1, 0, 1) if x or y])
    return d


def single(P, k=4, keep=0.72):
    """each cloud by itself: from its thickest place outwards until it meets the next one at a neck, or a nearer one stands before it"""
    H, W = P[0].shape; h, w = H // k, W // k; small = lambda x: x.reshape(h, k, w, k).mean((1, 3))
    a = small(P[0]); z = small(P[5] * P[0]) / np.maximum(a, 1e-4); turn = small(P[6]); m = a > 0.45; ends = ~m
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)): ends |= m & shift(m, -dy, -dx, False) & (np.abs(shift(z, -dy, -dx, 0.0) - z) > 0.012 * (1 + dy))
    D = away(ends, 120); of, over, peak, size = -np.ones((h, w), int), [], [], []

    def top(i):
        while over[i] != i: over[i] = over[over[i]]; i = over[i]
        return i
    for o in np.argsort(-D, axis=None, kind='stable'):
        y, x = divmod(int(o), w)
        if not m[y, x]: continue
        near = {top(of[y + i, (x + j) % w]) for i in (-1, 0, 1) for j in (-1, 0, 1) if (i or j) and 0 <= y + i < h and of[y + i, (x + j) % w] >= 0}
        if not near: over.append(len(over)); peak.append(D[y, x]); size.append(1); of[y, x] = len(over) - 1; continue
        near = sorted(near, key=lambda i: -peak[i])
        for i in near[1:]:
            if D[y, x] >= keep * peak[i] or size[i] < 60: over[i] = near[0]; size[near[0]] += size[i]
        of[y, x] = near[0]; size[near[0]] += 1
    of = np.array([top(i) if i >= 0 else -1 for i in of.ravel()]).reshape(h, w); return of, turn


def pieces(m):
    of, sizes = np.zeros(m.shape, int), [0]; H, W = m.shape
    for y0, x0 in zip(*np.nonzero(m)):
        if of[y0, x0]: continue
        n = len(sizes); of[y0, x0] = n; todo, k = [(y0, x0)], 0
        while todo:
            y, x = todo.pop(); k += 1
            for Y, X in ((y, (x + 1) % W), (y, (x - 1) % W), (y + 1, x), (y - 1, x)):
                if 0 <= Y < H and m[Y, X] and not of[Y, X]: of[Y, X] = n; todo.append((Y, X))
        sizes.append(k)
    return of, np.array(sizes)


def turns(P, spread, say=print):
    of, turn = single(P); h, w = of.shape; ids = [i for i in np.unique(of) if i >= 0]; at, step = {}, {}
    for i in ids:
        q = of == i; y, x = np.nonzero(q); at[i] = (np.angle(np.exp(2j * np.pi * x / w).mean()) / 2 / np.pi % 1 * AROUND, TOP - (y.mean() + 0.5) / h * HIGH, q.sum()); step[i] = int(np.clip(np.ceil((1 - turn[q].mean()) / 1.06 * 10 + 0.25), 1, 10))
    for (az, el), s in CHOSEN.items():
        i = of[int((TOP - el) / HIGH * h), int(az / AROUND * w) % w]
        if i < 0: raise SystemExit(f'no cloud at {az}, {el}: over.txt has changed, choose again (CHOSEN in whole.py)')
        step[i] = s
    big = [i for i in ids if at[i][2] > 150]
    for i in ids:          # (a scrap comes with the last of the big ones that it touches, else with the nearest: before its own cloud has come it would hang there like a bit of paper)
        if i in big: continue
        by = [j for j in np.unique(of[grow(of == i, 3)]) if j in big]; step[i] = max(step[j] for j in by) if by else step[min(big, key=lambda j: np.hypot((at[i][0] - at[j][0] + 60) % 120 - 60, at[i][1] - at[j][1]) - np.sqrt(at[j][2]) * 0.1)]
    # twice as fine. Where two clouds touch, the one that comes first gets an outline of its own there: discs round places inside it, each as wide as
    # its way to the next cloud and a little more, so that it ends in round bulges and not in a cut
    of = of.repeat(2, 0).repeat(2, 1); h, w = of.shape; seam = np.zeros(of.shape, bool)
    for dy, dx in ((0, 1), (1, 0)): o = shift(of, -dy, -dx, -1); e = (of != o) & (of >= 0) & (o >= 0); seam |= e | shift(e, dy, dx, False)
    D = away(seam, 24); S = np.zeros(of.shape, np.float32); rng = np.random.RandomState(7); val = lambda s: 1 - (s - 0.5) / 10

    def disc(y, x, r, v): n = int(r) + 1; i, j = np.mgrid[-n:n + 1, -n:n + 1]; o = i * i + j * j <= r * r; i, j = y + i[o], (x + j[o]) % w; o = (i >= 0) & (i < h); S[i[o], j[o]] = np.maximum(S[i[o], j[o]], v)
    for s in range(10, 0, -1):
        q = np.isin(of, [i for i in ids if step[i] == s]); S[q & (D > 3)] = val(s)
        for y in range(2, h, 5):
            for x in range(2, w, 5):
                Y, X, more = min(h - 1, y + rng.randint(-2, 3)), (x + rng.randint(-2, 3)) % w, rng.uniform(0, 4.5)
                if not q[Y, X] or D[Y, X] > 13: continue
                disc(Y, X, D[Y, X] + more, val(s))
    # hooks and crumbs, strips of a later cloud's edge, wait until that cloud has come: by themselves in a clear sky they look like dirt
    much = P[0].reshape(h, 2, w, 2).mean((1, 3)); a = much > 0.25
    for s in range(1, 10):
        here = lambda: a & (S >= val(s) - 0.01)
        m = here(); thick = grow(~grow(~m, 5), 5); cut = m & ~thick & grow(a & ~m, 9); S[cut] = val(s + 1); rim = list(zip(*np.nonzero(m & thick & grow(cut, 1))))
        for k in rng.permutation(len(rim))[:len(rim) // 3]: disc(*rim[k], rng.uniform(1.5, 5), val(s))          # (round bulges here too)
        m = here(); q, n = pieces(m); S[(n < 420)[q] & m] = val(s + 1)
    for i in sorted(big, key=lambda i: (step[i], at[i][0])): say('step %d: a cloud at %.0f round, %.0f up' % (step[i], at[i][0], at[i][1]))
    # a faint rim comes with the cloud it belongs to: the turn goes outwards from there, and where two meet the later one has it
    S[~a] = 0
    for _ in range(14): near = np.minimum.reduce([np.where(x > 0, x, 9) for x in (shift(S, 0, 1, 0), shift(S, 0, -1, 0), shift(S, 1, 0, 0), shift(S, -1, 0, 0))]); S = np.where((S == 0) & (near < 9), near, S)
    q, n = pieces(much > 0.12); f = lambda x: x.repeat(2, 0).repeat(2, 1); return spread(f(S)[None], f(S > 0).astype(np.float32), False)[0], f(grow((n < 420)[q] & (much > 0.12), 4))
