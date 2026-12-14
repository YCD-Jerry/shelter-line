"""Layout of the playable slice (intro, bars 1-8), shared by the Blender bake and the packer.

Pure Python (no bpy). The road comes from chart/shelter.chart.json through chart/linepath.py,
so the set is always laid out around the real road.

Screen space (metres on the image plane of the fixed game camera: ortho, yaw 45 deg, pitch 40 deg):
    sx = H * (x - z)                       NB: the camera shows +sx on the LEFT (screen right is H * (z - x));
                                           the tiles are symmetric about their centres, so only images flip
    sy = sin(P) * H * (x + z) + cos(P) * y  up on screen
"""
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.normpath(os.path.join(HERE, "..", "..", ".."))
sys.path.insert(0, os.path.join(REPO, "chart"))
import linepath  # noqa: E402

H = math.sqrt(0.5)
PITCH = math.radians(40)
SP, CP = math.sin(PITCH), math.cos(PITCH)

START_BEAT = -2.0          # the line appears here (1.2 s run-up before the first tap at beat 0)
END_BEAT = 33.0            # the road ends at the bar-9 corner; the slice ends on the bar-9 downbeat (beat 32)
DAWN = (15.0, 16.5)        # night -> morning crossfade (bar 4 beat 4 -> bar 5)
NIGHT_BEATS = (START_BEAT - 0.5, DAWN[1] + 0.5)
DAY_BEATS = (DAWN[0] - 0.5, END_BEAT + 1.0)

PPM = 40                   # plate pixels per metre (screen space)
TILE_PX = 1024
MARGIN_PX = 32             # rendered around each tile and cropped, so the denoiser has context
TILE_M = TILE_PX / PPM     # 25.6 m
COVER = (20.5, 19.5)       # half size (m) of the screen area kept around the line head

WIDE = {"cx": 0.0, "cy": 30.0, "w": 230.0, "h": 260.0, "ppm": 10}   # one low-res plate for pull-backs

# The set: two scales, both relative to the art script's own units.
K_FURN = 1.35              # bed, pillows, nightstand ... (art builds them at S = 11)
K_STRUCT = 1.70            # floor, dome, plinth, island (art: dome radius 44 -> 74.8)
FLOOR = -9.5               # game y of the bedroom floor
DOME_C = (34.95, 22.75)    # dome centre (x, z): holds the bed and the road up to beat ~22.5
DOME_R = 44.0 * K_STRUCT


def load_chart():
    with open(os.path.join(REPO, "chart", "shelter.chart.json"), encoding="utf-8") as f:
        return json.load(f)


def mpb(chart):
    return linepath.meters_per_beat(chart)


def slice_taps(chart):
    return [float(t["beat"]) for t in chart["taps"] if START_BEAT < float(t["beat"]) <= END_BEAT]


def path(chart):
    """[(beat, x, z)] corners of the road centre line from START_BEAT to END_BEAT."""
    m = mpb(chart)
    pts, _ = linepath.walk(slice_taps(chart), START_BEAT, (START_BEAT * m, 0.0), chart["line"]["start_dir"],
                           END_BEAT, m)
    return pts


def at_beat(pts, beat):
    return linepath.at(pts, beat)


def screen(x, y, z):
    return H * (x - z), SP * H * (x + z) + CP * y


def ground_of_screen(sx, sy):
    """The point on the road plane y = 0 that shows at screen (sx, sy)."""
    u, w = sy / SP, -sx
    return H * (u - w), H * (u + w)


def tiles_for(pts, b0, b1, step=0.1):
    out = set()
    b = b0
    while b <= b1:
        x, z = at_beat(pts, max(b, pts[0][0]))
        sx, sy = screen(x, 0.5, z)
        i0, i1 = math.floor((sx - COVER[0]) / TILE_M), math.floor((sx + COVER[0]) / TILE_M)
        j0, j1 = math.floor((sy - COVER[1]) / TILE_M), math.floor((sy + COVER[1]) / TILE_M)
        for i in range(i0, i1 + 1):
            for j in range(j0, j1 + 1):
                out.add((i, j))
        b += step
    return sorted(out)


def tile_center(i, j):
    return (i + 0.5) * TILE_M, (j + 0.5) * TILE_M


def exit_point(pts, y=0.5):
    """Where the road leaves the dome (first sample outside the dome wall at height y)."""
    r_wall = math.sqrt(max(DOME_R ** 2 - (y - FLOOR) ** 2, 0.0))
    b = 0.0
    while b < pts[-1][0]:
        x, z = at_beat(pts, b)
        if math.hypot(x - DOME_C[0], z - DOME_C[1]) > r_wall:
            return b, x, z
        b += 0.02
    return None


if __name__ == "__main__":
    c = load_chart()
    p = path(c)
    n = tiles_for(p, *NIGHT_BEATS)
    d = tiles_for(p, *DAY_BEATS)
    print("corners", len(p), "night tiles", len(n), "day tiles", len(d), "union", len(set(n) | set(d)))
    print("exit", exit_point(p))
    for b in (START_BEAT, 0, 8, 16, 24, 32, END_BEAT):
        x, z = at_beat(p, b)
        print(b, round(x, 1), round(z, 1), [round(v, 1) for v in screen(x, 0, z)],
              round(math.hypot(x - DOME_C[0], z - DOME_C[1]), 1))
