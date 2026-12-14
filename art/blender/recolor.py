"""Apply exact string replacements to a scene script (asserting each old string exists once)."""
import sys, json
def apply(path, pairs):
    s = open(path, encoding="utf-8").read()
    for old, new in pairs:
        n = s.count(old)
        assert n >= 1, f"{path}: not found: {old[:70]}"
        s = s.replace(old, new)
    open(path, "w", encoding="utf-8").write(s)
    print("recolored", path, len(pairs))
