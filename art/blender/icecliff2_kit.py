"""Verse 2 (bars 53-56) real-time models: the ice corridor kit.

blender -b -P art/blender/icecliff2_kit.py

Exports art/models/icecliff2_block.glb (faceted ice block, 1 m cube before scaling: the corridor sides are
rows of these at rising heights), icecliff2_wall.glb (a jagged ice-wall slab for the corridor's outer edge),
icecliff2_shard.glb (a crystal cluster that grows on taps) and a preview art/previews/icecliff2_kit.png.
Per docs/handoff.md "建模范围": no far giant cliffs, only the corridor along the road.
Colour from the film's ice cliff (art/film-style.md): bright cold blue-white ice, violet-blue shaded facets,
snow on top. Materials: pal_ice, pal_ice_shade, pal_snow, pal_crystal, pal_ice_glow (glows).
Origin at the base centre, front faces -Y.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

from bamboo2_kit import MODELS, PREVIEWS, block, export_glb, mat, mesh_from, preview, reset  # noqa: E402


def mats():
    return [mat('pal_ice', '#cfe2ff', 0.25), mat('pal_ice_shade', '#3f4690', 0.3),
            mat('pal_snow', '#f6f4ff', 0.6)]


def ice_block(rnd):
    """Faceted ice block, 1 x 1 x 1 m before scaling; the corridor walls are rows of these at rising heights."""
    shade = lambda r, p: 1 if (p.normal.x * 0.5 - p.normal.y * 0.8) < -0.05 and r.random() < 0.7 else 2
    return block('icecliff2_block', rnd, [mat('pal_snow', '#f6f4ff', 0.6), mat('pal_ice_shade', '#3f4690', 0.3),
                                          mat('pal_ice', '#cfe2ff', 0.25)], n=6, jitter=0.18, chamfer=0.1,
                 top_jit=0.08, side_mat=shade)


def ice_wall(rnd):
    """A slab of ice wall, 3 x 1 m footprint, 1 m tall before scaling, jagged top: the corridor's outer edge."""
    shade = lambda r, p: 1 if (p.normal.x * 0.5 - p.normal.y * 0.8) < -0.05 and r.random() < 0.7 else 2
    return block('icecliff2_wall', rnd, [mat('pal_snow', '#f6f4ff', 0.6), mat('pal_ice_shade', '#3f4690', 0.3),
                                         mat('pal_ice', '#cfe2ff', 0.25)], n=10, jitter=0.1, chamfer=0.06,
                 top_jit=0.05, sx=3.0, sy=1.0, peaks=3, side_mat=shade)


def shard(rnd):
    """Five hexagonal crystals leaning out from one base, heights 0.9-2.6 m."""
    mc = mat('pal_ice_glow', '#e8f3ff', 0.15, emit='#9fc8ff', emit_strength=1.0)   # glowing facets
    mc2 = mat('pal_crystal', '#5a6cb8', 0.2)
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
    reset(); export_glb([ice_block(rnd)], os.path.join(MODELS, 'icecliff2_block.glb'))
    reset(); export_glb([ice_wall(rnd)], os.path.join(MODELS, 'icecliff2_wall.glb'))
    reset(); s = shard(rnd); export_glb([s], os.path.join(MODELS, 'icecliff2_shard.glb'))
    reset()
    rnd = random.Random(53)
    for k in range(7):
        b = ice_block(rnd); b.location = (-9 + k * 3, 4, 0); b.scale = (2.5, 2.5, 1 + k * 0.8)
    w = ice_wall(rnd); w.location = (0, 12, 0); w.scale = (5, 3, 9)
    s = shard(rnd); s.location = (0, -2, 0); s.scale = (2, 2, 2)
    preview(os.path.join(PREVIEWS, 'icecliff2_kit.png'), bg='#2a1640', cam_loc=(0, -26, 12), look=(0, 6, 3), lens=30)


if __name__ == '__main__':
    main()
