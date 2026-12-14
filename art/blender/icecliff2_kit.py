"""Verse 2 (bars 53-56) real-time models: faceted ice cliff pieces and an ice crystal cluster.

blender -b -P art/blender/icecliff2_kit.py

Exports art/models/icecliff2_cliff_a.glb (a tall cluster of three ice spires),
icecliff2_cliff_b.glb (a broad wall of five columns), icecliff2_shard.glb (a crystal cluster that
grows on taps) and a preview art/previews/icecliff2_kit.png.
Colour comes from the film's ice cliff (art/film-style.md): bright cold blue-white ice, deeper
violet-blue in the shaded facets, snow on the flat tops. Materials: pal_ice, pal_ice_shade,
pal_snow, pal_crystal. Origin at the base centre, front faces -Y.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

from bamboo2_kit import MODELS, PREVIEWS, export_glb, mat, mesh_from, preview, reset  # noqa: E402


def mats():
    return [mat('pal_ice', '#cfe2ff', 0.25), mat('pal_ice_shade', '#7f95dc', 0.3),
            mat('pal_snow', '#f6f4ff', 0.6)]


def column(rnd, cx, cy, R, H, sides, rings_n, verts, faces, fm, lean=(0, 0)):
    """One irregular faceted prism with a jagged, snow-capped top."""
    base = len(verts)
    for j in range(rings_n + 1):
        t = j / rings_n
        z = H * t
        r = R * (1 - 0.35 * t ** 1.5) * (1 + rnd.uniform(-0.12, 0.12))
        ph = rnd.uniform(-0.15, 0.15)
        for i in range(sides):
            a = 2 * math.pi * i / sides + ph
            rr = r * (1 + rnd.uniform(-0.18, 0.18))
            verts.append((cx + lean[0] * t * H + math.cos(a) * rr, cy + lean[1] * t * H + math.sin(a) * rr * 0.8, z))
    for j in range(rings_n):
        for i in range(sides):
            a = base + j * sides + i; b = base + j * sides + (i + 1) % sides
            faces.append([a, b, b + sides, a + sides])
    # jagged top: centre peak plus a lower shoulder
    top0 = base + rings_n * sides
    pk = len(verts)
    tx = cx + lean[0] * H + rnd.uniform(-0.3, 0.3) * R; ty = cy + lean[1] * H + rnd.uniform(-0.3, 0.3) * R
    verts.append((tx, ty, H + rnd.uniform(0.25, 0.8) * R))
    for i in range(sides):
        faces.append([top0 + i, top0 + (i + 1) % sides, pk])


def colour_faces(obj, rnd):
    """Material by facet direction: up = snow, facing the light side = ice, else shade, with a few
    random light facets so the shading reads as cut ice."""
    me = obj.data
    for p in me.polygons:
        n = p.normal
        if n.z > 0.55:
            p.material_index = 2
        elif (n.x * 0.5 - n.y * 0.8 + n.z * 0.3) > 0.05 or rnd.random() < 0.18:
            p.material_index = 0
        else:
            p.material_index = 1


def cliff_a(rnd):
    verts, faces, fm = [], [], []
    column(rnd, 0, 0, 5.5, 46, 8, 7, verts, faces, fm, lean=(0.02, 0.0))
    column(rnd, -6.5, 1.5, 4.0, 30, 7, 5, verts, faces, fm, lean=(-0.05, 0.02))
    column(rnd, 6.0, 2.0, 4.5, 36, 7, 6, verts, faces, fm, lean=(0.05, 0.03))
    column(rnd, 2.0, -4.0, 2.6, 14, 6, 3, verts, faces, fm, lean=(0.04, -0.05))
    ob = mesh_from('icecliff2_cliff_a', verts, faces, mats())
    colour_faces(ob, rnd)
    return ob


def cliff_b(rnd):
    verts, faces, fm = [], [], []
    xs = [-16, -8, 0, 8, 16]
    hs = [26, 34, 40, 31, 22]
    for x, h in zip(xs, hs):
        column(rnd, x + rnd.uniform(-1.5, 1.5), rnd.uniform(-1.5, 1.5), rnd.uniform(4.5, 6.0), h * rnd.uniform(0.9, 1.1),
               7, 5, verts, faces, fm, lean=(rnd.uniform(-0.04, 0.04), rnd.uniform(-0.02, 0.04)))
    for x in (-12, 4, 12):
        column(rnd, x, -4.5, rnd.uniform(2.0, 3.0), rnd.uniform(7, 12), 6, 2, verts, faces, fm,
               lean=(rnd.uniform(-0.06, 0.06), -0.05))
    ob = mesh_from('icecliff2_cliff_b', verts, faces, mats())
    colour_faces(ob, rnd)
    return ob


def shard(rnd):
    """Five hexagonal crystals leaning out from one base, heights 0.9-2.6 m."""
    mc = mat('pal_crystal', '#e8f3ff', 0.15, emit='#9fc8ff', emit_strength=1.0)
    mc2 = mat('pal_crystal_core', '#a9c6ff', 0.2)
    verts, faces, fm = [], [], []
    spec = [(0, 0, 2.6, 0.32, (0.0, 0.0)), (0.45, 0.1, 1.7, 0.24, (0.28, 0.05)), (-0.4, 0.15, 1.4, 0.22, (-0.3, 0.08)),
            (0.1, -0.4, 1.1, 0.2, (0.05, -0.32)), (-0.15, 0.45, 0.9, 0.17, (-0.08, 0.3))]
    for (x, y, h, r, (lx, ly)) in spec:
        k = len(verts)
        for z, rr in ((0, r), (h * 0.78, r)):
            for i in range(6):
                a = 2 * math.pi * i / 6 + 0.2
                verts.append((x + lx * z + math.cos(a) * rr, y + ly * z + math.sin(a) * rr, z))
        tip = len(verts); verts.append((x + lx * h, y + ly * h, h))
        for i in range(6):
            a = k + i; b = k + (i + 1) % 6
            faces.append([a, b, b + 6, a + 6]); fm.append(0 if i % 2 else 1)
            faces.append([a + 6, b + 6, tip]); fm.append(0)
    return mesh_from('icecliff2_shard', verts, faces, [mc, mc2], fm)


def main():
    rnd = random.Random(53)
    reset(); a = cliff_a(rnd); export_glb([a], os.path.join(MODELS, 'icecliff2_cliff_a.glb'))
    reset(); b = cliff_b(rnd); export_glb([b], os.path.join(MODELS, 'icecliff2_cliff_b.glb'))
    reset(); s = shard(rnd); export_glb([s], os.path.join(MODELS, 'icecliff2_shard.glb'))
    reset()
    rnd = random.Random(53)
    a = cliff_a(rnd); b = cliff_b(rnd); s = shard(rnd)
    a.location = (-20, 30, 0); b.location = (18, 42, 0)
    s.location = (0, 0, 0); s.scale = (3, 3, 3)
    preview(os.path.join(PREVIEWS, 'icecliff2_kit.png'), bg='#2a1640', cam_loc=(0, -40, 3), look=(0, 30, 18), lens=28)


if __name__ == '__main__':
    main()
