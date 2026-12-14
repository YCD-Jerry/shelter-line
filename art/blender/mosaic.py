"""Tile images into one contact-sheet JPEG (for the gallery header).

blender -b -P mosaic.py -- <out.jpg> <columns> <tile_w> <gap> a.jpg b.jpg ...
Tiles keep a 16:9 shape; the sheet background is the gallery's ink colour.
"""
import sys

import bpy
import numpy as np

args = sys.argv[sys.argv.index("--") + 1:]
out, cols, tw, gap, files = args[0], int(args[1]), int(args[2]), int(args[3]), args[4:]
th = round(tw * 9 / 16)
rows = (len(files) + cols - 1) // cols
W, H = cols * tw + (cols + 1) * gap, rows * th + (rows + 1) * gap
sheet = np.zeros((H, W, 4), dtype=np.float32)
sheet[:, :] = (0.965, 0.949, 0.933, 1.0)
for k, f in enumerate(files):
    img = bpy.data.images.load(f)
    img.scale(tw, th)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(th, tw, 4)
    r, c = divmod(k, cols)
    y0 = H - (gap + (r + 1) * (th + gap))   # Blender images are stored bottom-up
    x0 = gap + c * (tw + gap)
    sheet[y0:y0 + th, x0:x0 + tw] = px
    bpy.data.images.remove(img)
o = bpy.data.images.new("sheet", W, H)
o.pixels = sheet.ravel()
o.filepath_raw = out
o.file_format = "JPEG"
scene = bpy.context.scene
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 85
try:
    scene.view_settings.view_transform = "Standard"
except TypeError:
    pass
o.save_render(out, scene=scene)
print("MOSAIC", out, W, H)
