# Puts a new set of taps into the chapter's chart. Everything else in level/chart.json stays as it is, and so do the places:
# they follow the phrases, not the single taps. Run it again whenever the taps change.
#   python tools/taps.py taps.json [level/chart.json]
# taps.json: {"taps": [{"t": second in ch1.mp3, "kind": "voice" | "instrument" | "drum", "why": ...}, ...]} or the list alone.
# Says what a layout has to know: how many taps each place has, the closest pairs, and the rests, where the camera may move.
import sys, json, os

def beat_at(m, s):
    k = 1
    while k < len(m) - 1 and m[k][1] <= s: k += 1
    (b0, s0), (b1, s1) = m[k - 1], m[k]; return b0 + (s - s0) * (b1 - b0) / (s1 - s0)

if __name__ == '__main__':
    src = sys.argv[1]; dst = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'level', 'chart.json')
    c = json.load(open(dst, encoding='utf-8')); d = json.load(open(src, encoding='utf-8')); raw = d['taps'] if isinstance(d, dict) else d; m = c['audio']['map']
    T = sorted(({'beat': round(beat_at(m, q['t']), 4), 'on': q.get('kind') or q.get('on'), **({'why': q['why']} if q.get('why') else {})} for q in raw), key=lambda q: q['beat'])
    keep = [q for q in T if c['start_beat'] < q['beat'] < c['end_beat']]; c['taps'] = keep
    head = {k: v for k, v in c.items() if k != 'taps'}; text = json.dumps(head, ensure_ascii=False, indent=1).rstrip('}\n') + ',\n "taps": [\n' + ',\n'.join('  ' + json.dumps(q, ensure_ascii=False) for q in keep) + '\n ]\n}\n'
    open(dst, 'w', encoding='utf-8').write(text); json.loads(text); B = [q['beat'] for q in keep]; print(f'{len(keep)} taps, {len(T) - len(keep)} outside the level')
    for s in c['sections']: a, b = (s['bars'][0] - 1) * 4, s['bars'][1] * 4; n = sum(a <= x < b for x in B); print(f"  {s['id']:8} {a:4}-{b:<4} {n:3} taps, {n / (b - a):.1f} a beat")
    print('  rests of 1.5 beats and more:', ', '.join(f'{x:.2f}-{y:.2f}' for x, y in zip(B, B[1:]) if y - x >= 1.5)); print('  closest pairs (beats):', ', '.join(f'{x:.2f}+{y - x:.2f}' for x, y in sorted(zip(B, B[1:]), key=lambda q: q[1] - q[0])[:6]))
    for h in c.get('hops', []):
        if any(h['from'] - 0.4 < x < h['to'] + 0.4 for x in B): print('  ! a tap falls on or near the hop at', h['from'])
