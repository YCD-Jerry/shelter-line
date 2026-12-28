# Carries taps from Jerry's video into a cut chapter, so that a join can move without anybody tapping again.
#   python carry.py chN.json taps.json out.json
# chN.json: what cut.py wrote. taps.json: a list of {"t": second in the video, "why": the note, syllable or drum hit it stands on, ...}
# out.json: the same taps with "s" (second in the cut song) and "beat" (its place in beats_s; .5 is halfway to the next beat).
# Taps in what was cut away are left out, and counted.
import sys, json
from bisect import bisect_right

LEAD = 0.012                          # cut.py starts a piece this much before its first beat, except at a song's own very start

def second(cut, t):
    for i, p in enumerate(cut['pieces']):
        if p['from'] - 0.03 <= t < p['to'] - 0.03: return p['at'] + t - p['from'] + (0 if i == 0 and cut['beats_s'][0] > 0.02 else LEAD)
    return None

def beat(cut, s):
    B = cut['beats_s']; i = min(max(bisect_right(B, s) - 1, 0), len(B) - 2); return i + (s - B[i]) / (B[i + 1] - B[i])

if __name__ == '__main__':
    cut, taps = (json.load(open(f, encoding='utf-8')) for f in sys.argv[1:3]); out = []
    for q in sorted(taps, key=lambda q: q['t']):
        s = second(cut, q['t'])
        if s is not None: out.append({**q, 's': round(s, 4), 'beat': round(beat(cut, s), 3)})
    out.sort(key=lambda q: q['s'])                                  # (a piece from later in the video may come first in the cut)
    json.dump(out, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False, indent=0); print(f'{len(out)} taps kept, {len(taps) - len(out)} were in what is cut away')
