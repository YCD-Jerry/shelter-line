"""Put a game screenshot next to the matching Cycles preview, same height, labelled.

    python game/slice/bake/compare.py <game screenshot> <art/previews/...png> <out.jpg> [label]
"""
import sys

from PIL import Image, ImageDraw, ImageFont


def main(game, preview, out, label=""):
    a, b = Image.open(game).convert("RGB"), Image.open(preview).convert("RGB")
    h = 900 if a.height < a.width else 1400
    a = a.resize((round(a.width * h / a.height), h), Image.LANCZOS)
    b = b.resize((round(b.width * h / b.height), h), Image.LANCZOS)
    pad, top = 24, 64
    im = Image.new("RGB", (a.width + b.width + pad * 3, h + top + pad), (24, 22, 34))
    im.paste(a, (pad, top))
    im.paste(b, (a.width + pad * 2, top))
    d = ImageDraw.Draw(im)
    try:
        f = ImageFont.truetype("msyh.ttc", 28)
    except OSError:
        f = ImageFont.load_default()
    d.text((pad, 16), "游戏里（实时）" + (f" · {label}" if label else ""), fill=(235, 235, 245), font=f)
    d.text((a.width + pad * 2, 16), "建模聊天的预览图（Cycles）", fill=(235, 235, 245), font=f)
    im.save(out, quality=88)
    print("wrote", out, im.size)


if __name__ == "__main__":
    main(*sys.argv[1:5])
