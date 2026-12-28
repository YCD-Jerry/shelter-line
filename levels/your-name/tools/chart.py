# Starts a chapter's chart.json from its cut song, or puts new taps into the one that is there (everything else in it stays).
#   python chart.py chN.json chN/level/chart.json [taps.json] [--half] [--zero=33]
# taps.json: what carry.py wrote. --half: count two of the song's beats as one (chapter 2: its beats are only 0.31 s apart).
# --zero=33: that beat of the song is the chart's beat 0, what comes before it has negative numbers (chapter 4: a verse was put in front
# after everything behind it had been built; nothing there had to be numbered again). start_beat is left to the chart.
# The engine takes the seconds from audio.map, so the joins, where a beat may be a few ms long or short, stay exact.
import sys, json, os
arg = [a for a in sys.argv[1:] if not a.startswith('--')]; H = 2 if '--half' in sys.argv else 1; Z = next((int(a[7:]) for a in sys.argv if a.startswith('--zero=')), 0)
cut = json.load(open(arg[0])); B = cut['beats_s']; out = arg[1]; taps = json.load(open(arg[2], encoding='utf-8')) if len(arg) > 2 else None
joins = []; n = 0
for p in cut['pieces']: joins.append(n); n += p['beats']
rows = sorted({i for i in range(Z % 8, len(B), 8)} | {0} | set(joins) | {j - 1 for j in joins if j} | {len(B) - 1})
c = json.load(open(out, encoding='utf-8')) if os.path.exists(out) else {'format': 'dancing-line-chart', 'version': 1, 'draft': True, 'note': 'The song is not in here (PLAN.md).',
  'audio': {'file': None, 'beats_per_bar': 4}, 'line': {'speed_mps': 12, 'start_dir': 'A', 'width_m': 0.8}, 'start_beat': -4, 'end_beat': len(B) // H, 'taps': [], 'gems': [], 'crowns': [], 'saves': []}
c['audio'].update({'bpm': round(60 * (len(B) - 1) / (B[-1] - B[0]) / H, 3), 'offset_s': B[Z], 'length_s': cut['length_s'], 'map': [[(i - Z) / H, B[i]] for i in rows]})
if taps is not None: c['taps'] = [{'beat': round((q['beat'] - Z) / H, 3), 'why': q.get('why', '')} for q in taps]; bad = [q for q in c['taps'] if not q['why']]; print(len(c['taps']), 'taps,', len(bad), 'without a reason')
os.makedirs(os.path.dirname(out) or '.', exist_ok=True); json.dump(c, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(out, c['audio']['bpm'], 'bpm')
