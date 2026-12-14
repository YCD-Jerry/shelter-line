"""Re-apply the dreamy grade to saved raw renders, without rendering again.

blender -b -P regrade.py -- <raw.png> <out.png> '<look as JSON>'
"""
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hq_lib as hq  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:]
raw, out, look = args[0], args[1], json.loads(args[2])
shutil.copyfile(raw, out)
hq.dreamy(out, look)
print("REGRADED", out)
