"""Pack the raw Cycles plates from bake_wake.py into what the game loads.

    python game/slice/bake/pack_plates.py

Crops each tile's render margin, writes colour tiles as WebP and height tiles as 8-bit PNG
into game/slice/assets/wake/, writes plates.json, and reports any beat where the set hides
the line on screen (the height map is above the line there).
Needs Pillow and numpy.
"""
import ast
import json
import math
import os
import sys
import tempfile

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import slice_layout as L  # noqa: E402

RAW = os.environ.get("SLICE_RAW", os.path.join(tempfile.gettempdir(), "shelter-slice-raw"))
OUT = os.path.join(L.REPO, "game", "slice", "assets", "wake")
QUALITY = int(os.environ.get("SLICE_WEBP_Q", "80"))
H_MIN, H_MAX = -12.8, 12.8


def crop(path):
    im = Image.open(path)
    m = L.MARGIN_PX
    return im.crop((m, m, m + L.TILE_PX, m + L.TILE_PX))


def main():
    os.makedirs(OUT, exist_ok=True)
    with open(os.path.join(RAW, "bake_info.txt")) as f:
        info = ast.literal_eval(f.read())
    night = {tuple(t) for t in info["night"]}
    day = {tuple(t) for t in info["day"]}
    tiles = sorted(night | day)
    heights = {}
    total = 0
    entries = []
    for i, j in tiles:
        e = {"i": i, "j": j}
        for tag, have in (("night", (i, j) in night), ("day", (i, j) in day)):
            src = os.path.join(RAW, f"{tag}_{i}_{j}.png")
            if have and os.path.exists(src):
                dst = os.path.join(OUT, f"{tag}_{i}_{j}.webp")
                crop(src).convert("RGB").save(dst, "WEBP", quality=QUALITY, method=6)
                total += os.path.getsize(dst)
                e[tag] = True
        src = os.path.join(RAW, f"h_{i}_{j}.png")
        if os.path.exists(src):
            h = crop(src).convert("L")
            dst = os.path.join(OUT, f"h_{i}_{j}.png")
            h.save(dst, optimize=True)
            total += os.path.getsize(dst)
            heights[(i, j)] = np.asarray(h, dtype=np.float32) / 255.0 * (H_MAX - H_MIN) + H_MIN
            e["h"] = True
        if len(e) > 2:
            entries.append(e)
    for tag in ("day", "night"):
        src = os.path.join(RAW, f"wide_{tag}.png")
        if os.path.exists(src):
            dst = os.path.join(OUT, f"wide_{tag}.webp")
            Image.open(src).convert("RGB").save(dst, "WEBP", quality=QUALITY - 4, method=6)
            total += os.path.getsize(dst)

    chart = L.load_chart()
    pts = L.path(chart)
    manifest = {
        "format": "shelter-slice-plates", "version": 1,
        "ppm": L.PPM, "tile_px": L.TILE_PX, "tile_m": L.TILE_M, "pitch_deg": 40,
        "height_range": [H_MIN, H_MAX],
        "start_beat": L.START_BEAT, "end_beat": L.END_BEAT, "dawn": list(L.DAWN),
        "wide": L.WIDE, "sun_dir": [round(v, 5) for v in info["sun"]],
        "floor_y": L.FLOOR, "dome": {"c": list(L.DOME_C), "r": L.DOME_R},
        "baked_taps": L.slice_taps(chart),
        "tiles": entries,
    }
    with open(os.path.join(OUT, "plates.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=1)
    print(f"{len(entries)} tiles, {total / 1e6:.2f} MB of images -> {OUT}")

    # Where would the set hide the line (top at y = 1)?
    hidden = []
    b = L.START_BEAT
    while b <= L.END_BEAT:
        x, z = L.at_beat(pts, b)
        for y in (0.5, 1.0):
            sx, sy = L.screen(x, y, z)
            i, j = math.floor(sx / L.TILE_M), math.floor(sy / L.TILE_M)
            hm = heights.get((i, j))
            if hm is None:
                continue
            px = L.TILE_PX - 1 - int((sx - i * L.TILE_M) * L.PPM)   # image left edge is the tile's +sx side
            py = L.TILE_PX - 1 - int((sy - j * L.TILE_M) * L.PPM)
            if 0 <= px < L.TILE_PX and 0 <= py < L.TILE_PX and hm[py, px] > y + 0.3:
                hidden.append(round(b, 2))
                break
        b += 0.05
    if hidden:
        runs, s, prev = [], hidden[0], hidden[0]
        for v in hidden[1:]:
            if v - prev > 0.11:
                runs.append((s, prev))
                s = v
            prev = v
        runs.append((s, prev))
        print("line hidden by the set at beats:", runs)
    else:
        print("line never hidden by the set")


if __name__ == "__main__":
    main()
