"""Preview of the intro-bedroom props together (imports art/models/room_*.glb), 40-degree camera.

    python3 art/blender/room_set_preview.py  -> art/previews/room_set.png
Layout here is only for looking at the props side by side; the real layout lives in the game.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bpy  # noqa: E402
import lowpoly as lp  # noqa: E402
import room_preview  # noqa: E402

PLACES = {   # name: (x, y, z, rot_z degrees)
    "room_bed": (-12, 4, 0, 0),
    "room_bear": (-1.5, -10, 0, 25),
    "room_dresser": (6, 12, 0, 0),
    "room_table": (12, -4, 0, 0),
    "room_curtain": (16, 16, 26, -45),
    "room_pendant": (8, 0, 30, 0),
}


def main():
    lp.reset_scene()
    for name, (x, y, z, rz) in PLACES.items():
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(lp.MODELS_DIR, name + ".glb"))
        roots = [o for o in bpy.data.objects if o not in before and o.parent is None]
        for r in roots:
            r.location = (x, y, z)
            r.rotation_euler = (0, 0, math.radians(rz))
    room_preview.render(os.path.join(lp.PREVIEWS_DIR, "room_set.png"), target=(2, 2, 5), dist=62,
                        line_at=(2, -18), samples=40)


main()
