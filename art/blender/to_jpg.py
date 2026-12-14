"""Convert preview PNGs to JPEG for the web gallery.

blender -b -P to_jpg.py -- <out_dir> <quality> a.png b.png ...
"""
import os
import sys

import bpy

args = sys.argv[sys.argv.index("--") + 1:]
out_dir, quality, files = args[0], int(args[1]), args[2:]
os.makedirs(out_dir, exist_ok=True)
scene = bpy.context.scene
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = quality
try:
    scene.view_settings.view_transform = "Standard"
except TypeError:
    pass
for f in files:
    img = bpy.data.images.load(f)
    img.colorspace_settings.name = "sRGB"
    out = os.path.join(out_dir, os.path.splitext(os.path.basename(f))[0] + ".jpg")
    img.save_render(out, scene=scene)
    bpy.data.images.remove(img)
    print("JPG", out, os.path.getsize(out))
