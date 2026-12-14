"""Intro (wake) real-time pieces, round 2 (storyboard docs/storyboard/intro.html, 2026-12-14).

Run:  blender -b -P art/blender/wake_kit2.py
Writes art/models/wake_pendant.glb, wake_sofa.glb, wake_drawers.glb, wake_flowerpot.glb,
wake_glowstar.glb, wake_step.glb.

Same rules as wake_kit.py: room at line scale (S = 11 x real size), solid colours, material names
are palette keys, origin at the bottom centre, front toward Blender -Y. Animation is done by the
game (scale, move, glow), so parts the game animates are separate named nodes:
- wake_pendant: shade material pal_pendant_glass and bulb pal_lamp_glow are separate (glow in code).
- wake_flowerpot: child nodes flower_a, flower_b (heads, origin at the stem tip, scale 0 -> 1 to
  bloom) and leaf_new (origin at its stem joint, scale or rotate to unfurl).
- wake_glowstar: one thin star, instanced about 40 times on the dome glass.
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import lowpoly as lp  # noqa: E402
from wake_kit import box, cyl  # noqa: E402  (wake_kit.main() is guarded below)

S = 11.0

# Film style card: night = deep purple-blue with amber pendants; morning = cool cyan-white light;
# pink only on the bed (the polka-dot sofa is a muted dusty pink because it is in the film).
PALETTE = {
    "pal_pendant_glass": "#e0a24e",   # amber glass shade
    "pal_lamp_glow": "#ffb860",       # bulb, glows in game
    "pal_brass": "#c9a36a",           # cap, cord, knobs
    "pal_sofa": "#d9a7ae",            # dusty pink upholstery
    "pal_sofa_dot": "#f4ece6",        # cream polka dots
    "pal_wood_dark": "#8a6a52",       # legs, drawer fronts
    "pal_wood_light": "#d8c3a8",      # carcass, floor planks
    "pal_floor_plank": "#c4ab8e",     # alternate plank tone
    "pal_pot": "#b97f62",             # terracotta pot
    "pal_plant": "#5f9a5a",           # stem and leaves
    "pal_flower_a": "#f2efe8",        # white flower
    "pal_flower_b": "#f0c65a",        # yellow flower
    "pal_glowstar": "#eaf7c4",        # glow-in-the-dark sticker (glows at night in game)
}


def mat(key):
    return lp.palette_material(key, PALETTE[key])


def rbox(bm, x0, x1, y0, y1, z0, z1, mi, r=0.0, seg=1):
    """Box with optional bevelled edges (bmesh bevel on the new geometry)."""
    verts = box(bm, x0, x1, y0, y1, z0, z1, mi)
    if r > 0:
        edges = list({e for v in verts for e in v.link_edges})
        bmesh.ops.bevel(bm, geom=edges, offset=r, segments=seg, affect="EDGES", profile=0.5)
    return verts


def lathe(bm, profile, sides, mi, cap_bottom=False, cap_top=False):
    """Surface of revolution around Z from [(radius, z), ...]."""
    rings = []
    for r, z in profile:
        rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / sides), r * math.sin(2 * math.pi * i / sides), z))
                      for i in range(sides)])
    for a, b in zip(rings, rings[1:]):
        for i in range(sides):
            bm.faces.new((a[i], a[(i + 1) % sides], b[(i + 1) % sides], b[i])).material_index = mi
    if cap_bottom:
        bm.faces.new(list(reversed(rings[0]))).material_index = mi
    if cap_top:
        bm.faces.new(rings[-1]).material_index = mi
    return rings


def build_pendant():
    """Amber glass saucer shade (film 0:54 / 2:36) with a bulb inside, brass cap and a 30 m cord.
    Origin at the bottom of the shade."""
    bm = bmesh.new()
    R = 0.19 * S          # shade radius (real 38 cm across)
    prof = [(0.25 * R, 0.0), (0.72 * R, 0.06 * R), (1.0 * R, 0.24 * R), (0.96 * R, 0.42 * R),
            (0.74 * R, 0.62 * R), (0.36 * R, 0.78 * R), (0.16 * R, 0.82 * R)]
    lathe(bm, prof, 16, 0, cap_bottom=True)
    res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.22 * R)
    for v in res["verts"]:
        v.co.z += 0.45 * R
    for f in {f for v in res["verts"] for f in v.link_faces}:
        f.material_index = 1
    top = 0.82 * R
    lathe(bm, [(0.2 * R, top - 0.02), (0.2 * R, top + 0.18 * R), (0.06 * R, top + 0.24 * R)], 8, 2, cap_top=True)
    cyl(bm, (0, 0, top + 0.24 * R), (0, 0, top + 30.0), 0.06, 4, 2, caps=False)
    return lp.new_object("wake_pendant", bm, [mat("pal_pendant_glass"), mat("pal_lamp_glow"), mat("pal_brass")])


def build_sofa():
    """Two-seat sofa, rounded cushions, cream polka dots on the upholstery. Front toward -Y."""
    W, D = 1.8 * S, 0.88 * S
    seat_z, arm_h, back_h = 0.42 * S, 0.62 * S, 0.86 * S
    leg = 0.1 * S
    bm = bmesh.new()
    r = 0.06 * S
    # 0 upholstery, 1 dots, 2 legs
    rbox(bm, -W / 2, W / 2, -D / 2, D / 2, leg, seat_z - 0.12 * S, 0, r, 2)                      # base
    for x0, x1 in ((-W / 2 + 0.2 * S, -0.01 * S), (0.01 * S, W / 2 - 0.2 * S)):            # seat cushions
        rbox(bm, x0, x1, -D / 2 + 0.02 * S, D / 2 - 0.22 * S, seat_z - 0.12 * S, seat_z, 0, r, 2)
    rbox(bm, -W / 2 + 0.18 * S, W / 2 - 0.18 * S, D / 2 - 0.24 * S, D / 2, seat_z - 0.12 * S, back_h, 0, r, 2)  # back
    for k in (-1, 1):                                                                            # arms
        x0, x1 = (-W / 2, -W / 2 + 0.2 * S) if k < 0 else (W / 2 - 0.2 * S, W / 2)
        rbox(bm, x0, x1, -D / 2, D / 2, leg, arm_h, 0, r * 1.2, 2)
    for x in (-W / 2 + 0.12 * S, W / 2 - 0.12 * S):                                              # legs
        for y in (-D / 2 + 0.1 * S, D / 2 - 0.1 * S):
            cyl(bm, (x, y, 0), (x, y, leg + 0.02), 0.04 * S, 6, 2)
    # Polka dots: small flat hexagons just proud of the front-facing and top surfaces.
    rng = random.Random(7)
    dot_r = 0.045 * S

    def dot(c, normal):
        n = Vector(normal).normalized()
        u = n.cross(Vector((0, 0, 1)) if abs(n.z) < 0.9 else Vector((1, 0, 0))).normalized()
        v = n.cross(u)
        ring = [bm.verts.new(Vector(c) + n * 0.03 + (u * math.cos(a) + v * math.sin(a)) * dot_r)
                for a in (2 * math.pi * i / 6 for i in range(6))]
        f = bm.faces.new(ring)
        f.material_index = 1
        if f.normal.dot(n) < 0:
            f.normal_flip()

    def scatter(x0, x1, z0, z1, y, normal, n):
        placed = []
        for _ in range(n * 6):
            if len(placed) >= n:
                break
            x, z = rng.uniform(x0, x1), rng.uniform(z0, z1)
            if all(math.hypot(x - a, z - b) > dot_r * 3.2 for a, b in placed):
                placed.append((x, z))
                dot((x, y, z), normal)

    scatter(-W / 2 + 0.3 * S, W / 2 - 0.3 * S, seat_z + 0.06 * S, back_h - 0.08 * S, D / 2 - 0.24 * S, (0, -1, 0), 16)
    scatter(-W / 2 + 0.25 * S, W / 2 - 0.25 * S, leg + 0.08 * S, seat_z - 0.2 * S, -D / 2, (0, -1, 0), 12)
    for x0, x1 in ((-W / 2 + 0.03 * S, -W / 2 + 0.17 * S), (W / 2 - 0.17 * S, W / 2 - 0.03 * S)):
        scatter(x0, x1, leg + 0.1 * S, arm_h - 0.1 * S, -D / 2, (0, -1, 0), 4)
    # Dots on the seat tops (normal up).
    placed = []
    for _ in range(80):
        if len(placed) >= 10:
            break
        x, y = rng.uniform(-W / 2 + 0.3 * S, W / 2 - 0.3 * S), rng.uniform(-D / 2 + 0.08 * S, D / 2 - 0.3 * S)
        if all(math.hypot(x - a, y - b) > dot_r * 3.2 for a, b in placed):
            placed.append((x, y))
            dot((x, y, seat_z), (0, 0, 1))
    return lp.new_object("wake_sofa", bm, [mat("pal_sofa"), mat("pal_sofa_dot"), mat("pal_wood_dark")])


def build_drawers():
    """Chest of five drawers on short legs, brass knobs. Front toward -Y."""
    W, D, Hh = 0.9 * S, 0.45 * S, 1.05 * S
    leg = 0.08 * S
    bm = bmesh.new()
    # 0 carcass, 1 drawer fronts, 2 knobs
    rbox(bm, -W / 2, W / 2, -D / 2, D / 2, leg, Hh, 0, 0.012 * S, 1)
    rbox(bm, -W / 2 - 0.02 * S, W / 2 + 0.02 * S, -D / 2 - 0.02 * S, D / 2 + 0.02 * S, Hh, Hh + 0.035 * S, 0, 0.01 * S, 1)
    n = 5
    gap = 0.018 * S
    z = leg + 0.04 * S
    hstep = (Hh - leg - 0.08 * S) / n
    for i in range(n):
        z0, z1 = z + i * hstep + gap / 2, z + (i + 1) * hstep - gap / 2
        rbox(bm, -W / 2 + 0.04 * S, W / 2 - 0.04 * S, -D / 2 - 0.02 * S, -D / 2 + 0.01, z0, z1, 1, 0.008 * S, 1)
        zc = (z0 + z1) / 2
        for x in ((-W / 4, W / 4) if i < n - 1 else (0.0,)):
            res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.025 * S)
            for v in res["verts"]:
                v.co += Vector((x, -D / 2 - 0.045 * S, zc))
            for f in {f for v in res["verts"] for f in v.link_faces}:
                f.material_index = 2
    for x in (-W / 2 + 0.06 * S, W / 2 - 0.06 * S):
        for y in (-D / 2 + 0.06 * S, D / 2 - 0.06 * S):
            cyl(bm, (x, y, 0), (x, y, leg + 0.01), 0.025 * S, 6, 1)
    return lp.new_object("wake_drawers", bm, [mat("pal_wood_light"), mat("pal_wood_dark"), mat("pal_brass")])


def leaf_mesh(name, length, width, m, bend=0.25):
    """A leaf blade lying along +Y from its origin (the joint), slight upward curl, both sides."""
    bm = bmesh.new()
    n = 5
    left, right, mid = [], [], []
    for i in range(n + 1):
        t = i / n
        y = t * length
        w = width * math.sin(math.pi * min(1.0, t * 1.05)) * 0.5
        z = bend * length * t * t
        mid.append(bm.verts.new((0, y, z + 0.06 * width)))
        left.append(bm.verts.new((-w, y, z)))
        right.append(bm.verts.new((w, y, z)))
    for i in range(n):
        bm.faces.new((left[i], left[i + 1], mid[i + 1], mid[i]))
        bm.faces.new((mid[i], mid[i + 1], right[i + 1], right[i]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    o = lp.new_object(name, bm, [m])
    return o


def flower_head(name, petals, radius, m, rng):
    """Flower head with its origin at the stem tip; opens upward (+Z)."""
    bm = bmesh.new()
    c = bm.verts.new((0, 0, 0.15 * radius))
    for k in range(petals):
        a0 = 2 * math.pi * k / petals
        tip = Vector((math.cos(a0) * radius, math.sin(a0) * radius, 0.45 * radius))
        l = Vector((math.cos(a0 - 0.32) * radius * 0.55, math.sin(a0 - 0.32) * radius * 0.55, 0.2 * radius))
        r = Vector((math.cos(a0 + 0.32) * radius * 0.55, math.sin(a0 + 0.32) * radius * 0.55, 0.2 * radius))
        vt, vl, vr = bm.verts.new(tip), bm.verts.new(l), bm.verts.new(r)
        bm.faces.new((c, vl, vt))
        bm.faces.new((c, vt, vr))
    res = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.22 * radius)
    for v in res["verts"]:
        v.co.z += 0.25 * radius
    return lp.new_object(name, bm, [m])


def build_flowerpot():
    """Terracotta pot with a stem cluster; flower_a, flower_b and leaf_new are separate child nodes."""
    rng = random.Random(11)
    bm = bmesh.new()
    Rb, Rt, Hp = 0.11 * S, 0.16 * S, 0.24 * S
    lathe(bm, [(Rb, 0.0), (Rt * 0.97, Hp * 0.82), (Rt * 1.08, Hp * 0.84), (Rt * 1.08, Hp), (Rt * 0.92, Hp),
               (Rt * 0.9, Hp * 0.9)], 12, 0, cap_bottom=True)
    # Soil disc.
    lathe(bm, [(Rt * 0.9, Hp * 0.9), (0.0, Hp * 0.92)], 12, 0)
    # Stems and fixed leaves (material 1).
    tips = {}
    for key, (x, y, h) in {"a": (-0.05 * S, 0.0, 0.5 * S), "b": (0.06 * S, 0.03 * S, 0.4 * S)}.items():
        cyl(bm, (x, y, Hp * 0.9), (x * 1.4, y, Hp + h - 0.2 * S), 0.012 * S, 4, 1, caps=False)
        tips[key] = Vector((x * 1.4, y, Hp + h - 0.2 * S))
    pot = lp.new_object("wake_flowerpot", bm, [mat("pal_pot"), mat("pal_plant")])
    # Fixed leaves as part of the pot mesh would need another bmesh pass; add two leaf objects joined in.
    fixed = []
    for ang, z in ((0.6, Hp * 0.95), (3.4, Hp * 1.05)):
        lf = leaf_mesh("leaf_fixed", 0.16 * S, 0.07 * S, mat("pal_plant"), bend=0.35)
        lf.location = (0, 0, z)
        lf.rotation_euler = (math.radians(-25), 0, ang)
        fixed.append(lf)
    bpy.ops.object.select_all(action="DESELECT")
    for o in fixed:
        o.select_set(True)
    pot.select_set(True)
    bpy.context.view_layer.objects.active = pot
    bpy.ops.object.join()
    # Animated children.
    fa = flower_head("flower_a", 6, 0.13 * S, mat("pal_flower_a"), rng)
    fb = flower_head("flower_b", 5, 0.11 * S, mat("pal_flower_b"), rng)
    fa.location, fb.location = tips["a"], tips["b"]
    leaf = leaf_mesh("leaf_new", 0.24 * S, 0.1 * S, mat("pal_plant"), bend=0.4)
    leaf.location = (0.0, -0.01 * S, Hp * 1.0)
    leaf.rotation_euler = (math.radians(-35), 0, math.radians(200))
    for c in (fa, fb, leaf):
        c.parent = pot
    return pot, [fa, fb, leaf]


def build_glowstar():
    """Thin five-point star sticker, 1 m across, facing -Y (stuck on the glass, facing in)."""
    bm = bmesh.new()
    R, r, T = 0.5, 0.2, 0.04
    front, back = [], []
    for k in range(10):
        a = math.pi / 2 + k * math.pi / 5
        rr = R if k % 2 == 0 else r
        lift = R * math.cos(math.pi / 5)      # lowest tips sit on z = 0 (origin at the bottom)
        front.append(bm.verts.new((rr * math.cos(a), -T, rr * math.sin(a) + lift)))
        back.append(bm.verts.new((rr * math.cos(a), 0.0, rr * math.sin(a) + lift)))
    cf = bm.verts.new((0, -T, R * math.cos(math.pi / 5)))
    cb = bm.verts.new((0, 0, R * math.cos(math.pi / 5)))
    for k in range(10):
        bm.faces.new((cf, front[(k + 1) % 10], front[k]))
        bm.faces.new((cb, back[k], back[(k + 1) % 10]))
        bm.faces.new((front[k], front[(k + 1) % 10], back[(k + 1) % 10], back[k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return lp.new_object("wake_glowstar", bm, [mat("pal_glowstar")])


def build_step():
    """Floor step block for bar 8: 3.2 x 3.2 m top made of planks, 0.9 m rise, origin bottom centre."""
    bm = bmesh.new()
    Wd, Hh = 3.2, 0.9
    rbox(bm, -Wd / 2, Wd / 2, -Wd / 2, Wd / 2, 0.0, Hh - 0.06, 0, 0.03, 1)
    n = 5
    pw = Wd / n
    for i in range(n):
        x0 = -Wd / 2 + i * pw + 0.025
        x1 = -Wd / 2 + (i + 1) * pw - 0.025
        rbox(bm, x0, x1, -Wd / 2 + 0.02, Wd / 2 - 0.02, Hh - 0.08, Hh, i % 2, 0.02, 1)
    return lp.new_object("wake_step", bm, [mat("pal_wood_light"), mat("pal_floor_plank")])


def count_tris(objs):
    return sum(lp.triangulate_and_count(o) for o in objs)


def main():
    lp.reset_scene()
    os.makedirs(lp.MODELS_DIR, exist_ok=True)
    report = []
    for name, build, limit in (("wake_pendant", build_pendant, 500), ("wake_sofa", build_sofa, 5000),
                               ("wake_drawers", build_drawers, 5000), ("wake_flowerpot", build_flowerpot, 500),
                               ("wake_glowstar", build_glowstar, 500), ("wake_step", build_step, 500)):
        out = build()
        objs = [out[0]] + out[1] if isinstance(out, tuple) else [out]
        tris = count_tris(objs)
        assert tris <= limit, (name, tris)
        path = os.path.join(lp.MODELS_DIR, name + ".glb")
        lp.export_glb(objs, path)
        dims = tuple(round(d, 2) for d in objs[0].dimensions)
        mats = sorted({m.name for o in objs for m in o.data.materials})
        report.append((name, tris, os.path.getsize(path), dims, mats, [o.name for o in objs[1:]]))
        print(f"KIT2 {name}: {tris} tris, {os.path.getsize(path)} bytes, size {dims}, materials {mats}, "
              f"children {[o.name for o in objs[1:]]}")
    return report


if __name__ == "__main__":
    main()
