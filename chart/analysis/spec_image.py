import numpy as np, json, sys
from PIL import Image, ImageDraw
d = np.load(sys.argv[4] if len(sys.argv) > 4 else "semi4_other.npz")
L = d["L"]; t0 = float(d["t0"]); dt = float(d["dt"]); midi = d["midi"]
cl = json.load(open("clusters.json"))
blue = [283.4252,283.8924,284.012,284.5248,285.8705,286.4934,286.6225,287.1228,287.9823,288.2269,288.6668,289.1145,289.367,289.8879,290.8924,291.3336,291.8367,292.6561,293.389,294.0807,294.7175,294.9478,296.7501,297.2971,297.431,297.6054]
extra = json.load(open("marks.json")) if len(sys.argv) > 5 else []
a, b = float(sys.argv[1]), float(sys.argv[2]); PX = 100
i0 = int((a - t0) / dt); i1 = int((b - t0) / dt)
S = L[i0:i1].T[::-1]; S = S / np.percentile(S, 99.5); S = np.clip(S, 0, 1)
RH = 8; W = int((b - a) * PX)
cols = np.linspace(0, S.shape[1] - 1, W).astype(int)
v = (S[:, cols] ** 0.8 * 255).astype(np.uint8)
v = np.repeat(v, RH, axis=0)
img = np.zeros((v.shape[0], W, 3), np.uint8)
img[..., 0] = v; img[..., 1] = (v * 0.6).astype(np.uint8); img[..., 2] = (v * 0.2).astype(np.uint8)
H = img.shape[0]
for k, m in enumerate(midi[::-1]):
    if m % 12 == 0: img[k * RH + RH - 1, :, :] = 70
top = 60
canvas = Image.new("RGB", (W, H + top + 30), (0, 0, 0)); canvas.paste(Image.fromarray(img), (0, top))
dr = ImageDraw.Draw(canvas)
for s in np.arange(np.ceil(a * 2) / 2, b, 0.5):
    x = int((s - a) * PX); dr.line([(x, top + H), (x, top + H + (8 if s % 1 else 16))], fill=(200, 200, 200))
    if s % 1 == 0: dr.text((x + 2, top + H + 14), f"{s:.0f}", fill=(255, 255, 255))
for x in blue:
    if a < x < b: X = int((x - a) * PX); dr.line([(X, 0), (X, 16)], fill=(0, 255, 255), width=2)
for o in cl:
    if a < o["t"] < b: X = int((o["t"] - a) * PX); dr.line([(X, 20), (X, 36)], fill=(0, 255, 0) if o["kind"] == "P" else (255, 0, 0), width=2)
for x in extra:
    if a < x < b: X = int((x - a) * PX); dr.line([(X, 40), (X, 56)], fill=(255, 80, 255), width=2)
for k, m in enumerate(midi[::-1]):
    if m % 12 == 0: dr.text((2, top + k * RH - 10), f"C{m//12-1}", fill=(255, 255, 255))
canvas.save(sys.argv[3])
