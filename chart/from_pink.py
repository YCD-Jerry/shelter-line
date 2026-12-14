"""游戏谱面 = 打点工具里的粉色点（整首）。
用法：把 db 文档 takes/lyrics 的 layers.pink（短片版秒数）存成 takes/pink.json，然后
    python from_pink.py && python compose.py && python check.py
秒数换成拍：(秒 - 49.638) / 0.6，吸到 1/12 拍（第 96 小节起的慢速结尾不在整拍上，所以用 1/12）。"""
import json
from pathlib import Path
HERE = Path(__file__).parent
secs = json.loads((HERE / "takes/pink.json").read_text(encoding="utf-8"))["times"]
beats = sorted({round((t - 49.638) / 0.6 * 12) / 12 for t in secs})
spec = json.loads((HERE / "takes/jerry-spec.json").read_text(encoding="utf-8"))
spec["sections"] = [{"beat_range": [-4, 10000], "digits": "", "beats": beats,
                     "from": "打点工具粉色点（takes/pink.json），整首照用"}]
(HERE / "takes/jerry-spec.json").write_text(json.dumps(spec, ensure_ascii=False, indent=1), encoding="utf-8")
print("粉色点", len(secs), "→", len(beats), "下")
