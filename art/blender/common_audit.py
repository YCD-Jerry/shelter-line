"""Check .glb files against art/style-bible.md.

blender -b -P art/blender/common_audit.py -- [prefix ...]      (no prefix = every file in art/models)

Per file: triangles, bytes, materials (<= 4, all pal_*), origin at the bottom (min height ~ 0),
pink / pastel colours outside the allowed keys, span over about 60 m (corridor rule). Prints one line per file and a total per prefix.
"""
import colorsys
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402

import lowpoly as lp  # noqa: E402

PINK_OK = {"pal_line", "pal_bed_pink", "pal_heart", "pal_sofa", "pal_crown_gem", "pal_sofa_dot"}
BIG = ("dome", "bed", "sofa", "drawers", "bigtree")    # names allowed up to 5000 tris; others 500 unless > 3 m


def srgb(c):
    return [(x * 12.92 if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055) for x in c[:3]]


def audit(path):
    lp.reset_scene()
    bpy.ops.import_scene.gltf(filepath=path)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    tris = sum(lp.triangulate_and_count(o) for o in meshes)
    mats = sorted({m.name.split(".")[0] for o in meshes for m in o.data.materials if m})
    notes = []
    bad = [m for m in mats if not m.startswith("pal_")]
    if bad:
        notes.append(f"材质名不是 pal_*: {bad}")
    if len(mats) > 4:
        notes.append(f"材质 {len(mats)} 个 > 4")
    zs = [(o.matrix_world @ v.co).z for o in meshes for v in o.data.vertices]
    if zs and abs(min(zs)) > 0.05:
        notes.append(f"原点不在底面（最低点 {min(zs):.2f}）")
    size = max((o.dimensions.length for o in meshes), default=0)
    if meshes:
        xs = [(o.matrix_world @ v.co).x for o in meshes for v in o.data.vertices]
        ys = [(o.matrix_world @ v.co).y for o in meshes for v in o.data.vertices]
        span = max(max(xs) - min(xs), max(ys) - min(ys), max(zs) - min(zs))
        if span > 60:
            notes.append(f"跨度 {span:.0f} 米 > 60：走廊外的巨物？拆成积木或缩成雾里的剪影")
    limit = 5000 if any(b in os.path.basename(path) for b in BIG) or size > 6 else 500
    if tris > limit:
        notes.append(f"{tris} 面 > {limit}")
    for m in bpy.data.materials:
        key = m.name.split(".")[0]
        if not m.use_nodes or key in PINK_OK:
            continue
        b = next((n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if b is None:
            continue
        r, g, bl = srgb(b.inputs["Base Color"].default_value)
        h, s, v = colorsys.rgb_to_hsv(max(r, 0), max(g, 0), max(bl, 0))
        if (0.86 < h or h < 0.03) and s > 0.2 and v > 0.7:
            notes.append(f"{key} 偏粉 #{int(r*255):02x}{int(g*255):02x}{int(bl*255):02x}")
        elif v > 0.85 and 0.2 <= s <= 0.5 and not key.endswith(("_glow", "_core")) \
                and not key.startswith("pal_beam") and key not in ("pal_glowstar", "pal_screen"):
            notes.append(f"{key} 偏马卡龙 #{int(r*255):02x}{int(g*255):02x}{int(bl*255):02x}")
    return tris, os.path.getsize(path), mats, notes


def main():
    prefixes = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    files = sorted(f for f in os.listdir(lp.MODELS_DIR) if f.endswith(".glb")
                   and (not prefixes or any(f.startswith(p) for p in prefixes)))
    totals = {}
    for f in files:
        tris, size, mats, notes = audit(os.path.join(lp.MODELS_DIR, f))
        pre = f.split("_")[0]
        t = totals.setdefault(pre, [0, 0, 0])
        t[0] += 1
        t[1] += tris
        t[2] += size
        print(f"AUDIT {f}: {tris} 面, {size / 1024:.1f} KB, {mats} {'OK' if not notes else '; '.join(notes)}")
    for pre, (n, tris, size) in totals.items():
        flag = "" if size <= 2 * 1024 * 1024 else "  超过 2 MB"
        print(f"AUDIT-TOTAL {pre}: {n} 个文件, {tris} 面, {size / 1024:.0f} KB{flag}")


main()
