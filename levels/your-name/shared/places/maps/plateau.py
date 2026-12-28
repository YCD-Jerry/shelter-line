#!/usr/bin/env python3
"""Real houses of Tokyo out of the Japanese government's open city model, as a list of boxes a level can carry.

    python3 plateau.py fetch  WORK shinjuku shibuya minato chiyoda       about 1.4 GB, once, into a folder outside the repository
    python3 plateau.py read   WORK                                       all houses of these wards in metres round the city hall -> WORK/all.pkl
    python3 plateau.py view   WORK gyoen.js --at 35.6843 139.7163 --eye 24 --from 232 --to 332 --near 260
    python3 plateau.py tall   WORK tall.js --over 60                     every house over 60 m, for a map of the whole city

Source: 3D都市モデル（Project PLATEAU）千代田区・港区・新宿区・渋谷区（2025年度）, 国土交通省, https://www.mlit.go.jp/plateau/
Terms: Public Data License 1.0 (compatible with CC BY 4.0): name the source, and say that it was worked over.
https://www.mlit.go.jp/plateau/site-policy/   What we do to it: every house becomes a few upright boxes; colours and windows are ours.
Needs numpy and DracoPy.
"""
import argparse, concurrent.futures as cf, json, os, pickle, struct, unicodedata, urllib.request
import numpy as np

HOST = 'https://assets.cms.plateau.reearth.io/assets/'
TAIL = '_pref_2025_citygml_1_op_bldg_3dtiles_%s_lod2_no_texture/'
WARD = {'shinjuku': ('60/2ddca9-285f-422c-b8e6-70661dfc6d49/', '13104_shinjuku-ku'), 'shibuya': ('4c/92c509-8082-47cb-9c0c-cab712d49dbd/', '13113_shibuya-ku'),
        'minato': ('c7/1aabcb-eb54-4cfe-9b75-3a6458c9d29e/', '13103_minato-ku'), 'chiyoda': ('72/e900e5-938c-4376-a9de-a124b270880c/', '13101_chiyoda-ku')}
LAT, LON = 35.68966, 139.69170                       # the city hall: everything is counted from here, in metres east and north
CREDIT = '出典：国土交通省 PLATEAU（https://www.mlit.go.jp/plateau/）3D都市モデル（千代田区・港区・新宿区・渋谷区、2025年度）を加工して作成'

# ---------------------------------------------------------------- fetch
def get(url):
    for _ in range(4):
        try: return urllib.request.urlopen(url, timeout=60).read()
        except Exception as e: err = e
    raise SystemExit(f'{url}: {err}')

def fetch(work, wards):
    for w in wards:
        head, name = WARD[w]; base = HOST + head + name + TAIL % name; os.makedirs(f'{work}/{w}', exist_ok=True); leaves = []
        def walk(n):
            if 'content' in n: leaves.append(n['content'].get('uri') or n['content']['url'])
            for c in n.get('children', []): walk(c)
        walk(json.loads(get(base + 'tileset.json'))['root'])
        def one(u):
            p = f'{work}/{w}/' + u.replace('/', '_')
            if not os.path.exists(p): open(p, 'wb').write(get(base + u))
        with cf.ThreadPoolExecutor(12) as ex: list(ex.map(one, leaves))
        json.dump(leaves, open(f'{work}/{w}/leaves.json', 'w')); print(w, len(leaves), 'tiles')

# ---------------------------------------------------------------- read
def ecef(la, lo):
    a, e2 = 6378137.0, 6.69437999014e-3; la, lo = np.radians(la), np.radians(lo); N = a / np.sqrt(1 - e2 * np.sin(la) ** 2)
    return np.array([N * np.cos(la) * np.cos(lo), N * np.cos(la) * np.sin(lo), N * (1 - e2) * np.sin(la)])

def local(la, lo):
    s, c = np.sin(np.radians(LAT)), np.cos(np.radians(LAT)); t, u = np.sin(np.radians(LON)), np.cos(np.radians(LON))
    return np.array([[-t, u, 0], [-s * u, -s * t, c], [c * u, c * t, s]]) @ (ecef(la, lo) - ecef(LAT, LON))

def read(work):
    import DracoPy
    s, c = np.sin(np.radians(LAT)), np.cos(np.radians(LAT)); t, u = np.sin(np.radians(LON)), np.cos(np.radians(LON))
    R, O, out = np.array([[-t, u, 0], [-s * u, -s * t, c], [c * u, c * t, s]]), ecef(LAT, LON), {}
    for w in WARD:
        if not os.path.exists(f'{work}/{w}/leaves.json'): continue
        for uri in json.load(open(f'{work}/{w}/leaves.json')):
            b = open(f'{work}/{w}/' + uri.replace('/', '_'), 'rb').read(); fj, fb, bj, bb = struct.unpack('<4I', b[12:28]); o = 28 + fj + fb
            T = json.loads(b[o:o + bj]); o += bj + bb; j = struct.unpack('<I', b[o + 12:o + 16])[0]; G = json.loads(b[o + 20:o + 20 + j]); q = o + 28 + j; n = len(T['gml_id'])
            name, use = (T.get(k) or [None] * n for k in ('gml:name', 'bldg:usage'))
            for p in G['meshes'][0]['primitives']:
                D = p['extensions']['KHR_draco_mesh_compression']; V = G['bufferViews'][D['bufferView']]; at = q + V.get('byteOffset', 0); m = DracoPy.decode(b[at:at + V['byteLength']])
                P = np.asarray(m.points, np.float64).reshape(-1, 3); I = np.asarray(m.faces).reshape(-1, 3); B = np.asarray(m.get_attribute_by_unique_id(D['attributes']['_BATCHID'])['data']).reshape(-1).astype(int)[I[:, 0]]
                L = (np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1) + np.array(G['extensions']['CESIUM_RTC']['center']) - O) @ R.T          # (glTF has y upward, the earth has not)
                for k in np.unique(B):
                    tri, g = L[I[B == k]], T['gml_id'][k]
                    if g not in out or len(tri) > len(out[g]['tri']): out[g] = dict(tri=tri.astype(np.float32), name=name[k], use=use[k])          # (a house may lie in several tiles: the finest one counts)
        print(w, len(out), 'houses so far', flush=True)
    pickle.dump(out, open(f'{work}/all.pkl', 'wb'))

# ---------------------------------------------------------------- a house as a few upright boxes
def turned(P):                                       # the direction in which its rectangle is smallest
    best = None
    for a in np.radians(np.arange(0, 90, 1.5)):
        c, s = np.cos(a), np.sin(a); x, y = P[:, 0] * c + P[:, 1] * s, P[:, 1] * c - P[:, 0] * s; A = np.ptp(x) * np.ptp(y)
        if best is None or A < best[0]: best = (A, a)
    return best[1]

def rects(M, deep):                                  # the filled part of a picture as a few rectangles
    iy, ix = np.nonzero(M)
    if len(iy) == 0: return []
    y0, y1, x0, x1 = iy.min(), iy.max() + 1, ix.min(), ix.max() + 1; S = M[y0:y1, x0:x1]; full = S.mean()
    if full > 0.80 or deep == 0 or S.size < 60:
        r, c = S.mean(1) > 0.4 * full, S.mean(0) > 0.4 * full                                                                           # (a porch of a few cells does not make the house wider)
        return [(x0 + np.argmax(c), x1 - np.argmax(c[::-1]), y0 + np.argmax(r), y1 - np.argmax(r[::-1]))] if r.any() and c.any() else []
    def waste(Q): a, b = np.nonzero(Q); return 0 if len(a) == 0 else np.ptp(a) * np.ptp(b) + np.ptp(a) + np.ptp(b) + 1 - len(a)
    cut = min([(waste(S[:k]) + waste(S[k:]), 0, k) for k in range(2, S.shape[0] - 1, max(1, S.shape[0] // 24))] + [(waste(S[:, :k]) + waste(S[:, k:]), 1, k) for k in range(2, S.shape[1] - 1, max(1, S.shape[1] // 24))], default=None)
    if cut is None: return rects(M, 0)
    A, B = M.copy(), M.copy(); k = cut[2]
    if cut[1] == 0: A[y0 + k:] = 0; B[:y0 + k] = 0
    else: A[:, x0 + k:] = 0; B[:, :x0 + k] = 0
    return rects(A, deep - 1) + rects(B, deep - 1)

def boxes(tri, fine=1.0):
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); l = np.linalg.norm(n, axis=1) + 1e-9; up = tri[n[:, 2] / l > 0.25]; z0 = float(tri[..., 2].min())
    if len(up) == 0: return []
    P = tri.reshape(-1, 3)[:, :2]; a = turned(P); c, s = np.cos(a), np.sin(a); U = np.stack([up[..., 0] * c + up[..., 1] * s, up[..., 1] * c - up[..., 0] * s, up[..., 2] - z0], -1); lo = U[..., :2].reshape(-1, 2).min(0); hi = U[..., :2].reshape(-1, 2).max(0)
    e = max(fine, float((hi - lo).max()) / 70); W, D = (np.ceil((hi - lo) / e).astype(int) + 1); Z = np.zeros((D, W), np.float32)
    for t in U:
        q = (t[:, :2] - lo) / e; i0, j0 = np.floor(q.min(0)).astype(int); i1, j1 = np.ceil(q.max(0)).astype(int) + 1; X, Y = np.meshgrid(np.arange(i0, min(i1, W)) + 0.5, np.arange(j0, min(j1, D)) + 0.5)
        d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-6: continue
        l0 = ((q[1, 1] - q[2, 1]) * (X - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y - q[2, 1])) / d; l1 = ((q[2, 1] - q[0, 1]) * (X - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y - q[2, 1])) / d; l2 = 1 - l0 - l1; k = (l0 >= -0.01) & (l1 >= -0.01) & (l2 >= -0.01)
        z = l0 * t[0, 2] + l1 * t[1, 2] + l2 * t[2, 2]; A = Z[j0:j0 + X.shape[0], i0:i0 + X.shape[1]]; A[k] = np.maximum(A[k], z[k])
    v = np.sort(Z[Z > 1.5]); out = []
    if len(v) == 0: return []
    step, levels, i = max(3.0, 0.05 * v[-1]), [], 0                                                                                       # roofs of nearly one height are one roof
    while i < len(v):
        k = np.searchsorted(v, v[i] + step, 'right'); levels.append([float(np.median(v[i:k])), k - i]); i = k
    levels = [q for i, q in enumerate(levels) if q[1] > (0.02 if i == len(levels) - 1 else 0.07) * len(v)] or [[float(np.median(v)), 1]]
    foot = 0.0
    for z, _ in levels:
        for x0, x1, y0, y1 in rects(Z > (foot + (z - foot) * 0.55 if foot else 1.5), 2 if z > 25 else 1):
            w, d = (x1 - x0) * e, (y1 - y0) * e; x, y = lo[0] + (x0 + x1) / 2 * e, lo[1] + (y0 + y1) / 2 * e
            if w > 1.5 and d > 1.5: out.append((x * c - y * s, x * s + y * c, foot, z - foot, w, d, a))
        foot = z
    return [(*b, z0) for b in out]

KIND = {'共同住宅': 1, '住宅': 1, '店舗等併用共同住宅': 1, '店舗等併用住宅': 1, '業務施設': 2, '商業施設': 3, '宿泊施設': 4, '官公庁施設': 5, '文教厚生施設': 5}          # what sort of walls it gets
MARK = {'NTTドコモ代々木ビル': 1, '東京都庁第一本庁舎': 2, 'モード学園コクーンタワー': 3, '新宿三井ビル': 4, '損保ジャパン本社ビル': 5}          # those that landmarks.js draws: only where they stand and how large (kind: minus its number)
MARKS_AT = {6: (4868, -3446, 90), 7: (3380, -3264, 110)}          # Tokyo Tower and the tower of Roppongi have no name of their own in the data
def mark(H):
    q = H['tri'].reshape(-1, 3); m = MARK.get(unicodedata.normalize('NFKC', H['name'] or ''), 0); c = (q[:, :2].min(0) + q[:, :2].max(0)) / 2
    for n, (x, y, r) in MARKS_AT.items():
        if np.hypot(c[0] - x, c[1] - y) < r and np.ptp(q[:, 2]) > 200: m = n
    return m
def rows(H, ox, oy, oz):                    # x to the east, z to the south (so that a map lies in the picture as it lies in three.js), y up, all from the eye's foot; ry the way three.js turns
    m = mark(H)
    if m:
        q = H['tri'].reshape(-1, 3); a = turned(q[:, :2]); c, s = np.cos(a), np.sin(a); u, v = q[:, 0] * c + q[:, 1] * s, q[:, 1] * c - q[:, 0] * s; um, vm = (u.min() + u.max()) / 2, (v.min() + v.max()) / 2; z0 = q[:, 2].min()
        return [[round(float(t), 1) for t in (um * c - vm * s - ox, z0 - oz, -(um * s + vm * c - oy), np.ptp(u), np.ptp(q[:, 2]), np.ptp(v))] + [round(float(a), 3), -m]]
    return [[round(v, 1) for v in (x - ox, z0 - oz + f, -(y - oy), w, h, d)] + [round(a, 3), KIND.get(H['use'], 0)] for x, y, f, h, w, d, a, z0 in boxes(H['tri'])]

def write(path, name, what, L, more=''):
    with open(path, 'w') as f:
        f.write(f'// {what}\n// {CREDIT}\n// (Public Data License 1.0, compatible with CC BY 4.0: https://www.mlit.go.jp/plateau/site-policy/). Made by plateau.py, do not edit.\n{more}')
        f.write(f'// every house: its boxes one after the other, [east, foot, south, width, height, depth, turn, kind], metres from the point named above; kind: 1 flats 2 offices 3 shops 4 hotel 5 school, public 0 unknown, below 0 a landmark\nexport const {name} = ' + json.dumps(L, separators=(',', ':')).replace('.0,', ',').replace('.0]', ']') + ';\n')
    print(path, len(L), 'houses', sum(map(len, L)), 'boxes', os.path.getsize(path) // 1000, 'kB')

def view(A, o):
    ex, ey, _ = local(*o.at); near = [h['tri'][..., 2].min() for h in A.values() if np.hypot(*(h['tri'][0, 0, :2] - (ex, ey))) < 120]; gz = float(np.median(near)); eye = gz + o.eye; mid = np.radians((o.a0 + o.a1) / 2); half = np.radians((o.a1 - o.a0) / 2)
    C = []
    for g, h in A.items():
        q = h['tri'].reshape(-1, 3); v = q[:, :2] - (ex, ey); r = np.hypot(*v.T); az = (np.arctan2(v[:, 0], v[:, 1]) - mid + np.pi) % (2 * np.pi) - np.pi
        if r.min() < o.near or r.min() > o.reach or abs(np.median(az)) > half: continue
        C.append((float(r.min()), float(az.min()), float(az.max()), float(((q[:, 2] - eye) / r).max()), g))
    C.sort(); bins = 6000; sky = np.full(bins, -1.0); keep = []                          # the edge of all that stands nearer: what does not come out over it anywhere is not seen
    for r, a0, a1, top, g in C:
        i, k = (int(np.clip((a + half) / (2 * half) * bins, 0, bins - 1)) for a in (a0, a1)); S = sky[i:k + 1]
        if (top > S + (0.0008 if r < 1500 else 0.0016)).mean() < 0.08: continue
        keep.append(g); w = A[g]['tri'][..., 2]; S[:] = np.maximum(S, (np.percentile(w, 60) - eye) / r)
    L = [q for q in (rows(A[g], ex, ey, gz) for g in keep) if q]
    write(o.out, 'HOUSES', f'What one sees of Tokyo from {o.at[0]}, {o.at[1]} ({o.eye:g} m over the street) between {o.a0:g} and {o.a1:g} degrees of the compass.', L)

def tall(A, o):
    L = [q for q in (rows(h, 0, 0, 0) for g, h in A.items() if np.ptp(h['tri'][..., 2]) > o.over) if q]
    write(o.out, 'TALL', f'Every house over {o.over:g} m in the wards of Chiyoda, Minato, Shinjuku and Shibuya, from the city hall ({LAT}, {LON}), heights over the sea.', L)

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = p.add_subparsers(dest='do', required=True)
    q = s.add_parser('fetch'); q.add_argument('work'); q.add_argument('wards', nargs='+', choices=WARD)
    q = s.add_parser('read'); q.add_argument('work')
    q = s.add_parser('view'); q.add_argument('work'); q.add_argument('out'); q.add_argument('--at', nargs=2, type=float, required=True); q.add_argument('--eye', type=float, default=24); q.add_argument('--from', dest='a0', type=float, required=True); q.add_argument('--to', dest='a1', type=float, required=True); q.add_argument('--near', type=float, default=100); q.add_argument('--reach', type=float, default=9000)
    q = s.add_parser('tall'); q.add_argument('work'); q.add_argument('out'); q.add_argument('--over', type=float, default=60)
    o = p.parse_args()
    if o.do == 'fetch': fetch(o.work, o.wards)
    elif o.do == 'read': read(o.work)
    else: {'view': view, 'tall': tall}[o.do](pickle.load(open(o.work + '/all.pkl', 'rb')), o)
