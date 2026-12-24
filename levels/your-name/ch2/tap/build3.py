# The third chart: Jerry's second round on the page kept to the last tap, and the outro filled the way he fills.
#   python build3.py ch2.json edits.json rows_b.json     (edits.json: what the page saved) -> rows_d.json, taps_d.json
import json, sys
import carry
from build_time import T
cut, D, R = (json.load(open(f)) for f in sys.argv[1:4]); sys.argv = sys.argv[:1] + ['x', 'x']
from ev import mel, lev, hit, B
c = set(D['cut']); mv = {m['id']: m['to'] for m in D['moved']}; NM = 'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split()
def video(s): p = [p for p in cut['pieces'] if p['at'] <= s + .03][-1]; return s - p['at'] + p['from'] - carry.LEAD
def drums(q): return [a for a, i, t in (('底鼓', 0, .3), ('军鼓', 1, .3), ('镲', 2, .3)) if hit('drums', q, i) >= t]
E = [dict(r, on=i not in c) for i, r in enumerate(R)]; assert not mv
for s in D['added']:
    t = video(s); q = round((B(t - 126.9)) * 2) / 2; p, v, m, P = mel(q); d = drums(q)
    if p and lev('vocals', q) > .3 and v: k, w, n = 'w', f'人声的字，唱 {NM[v[0]]}（{v[1]} 份乐谱都有）', NM[v[0]]
    else: k, w, n = 'd', '乐队停下来的那几下鼓，半拍一下不断' + (f"（这里有{'、'.join(d)}）" if d else '（这里鼓声很轻，跟着你的拍子）'), '鼓'
    E.append(dict(q=q, t=round(t, 4), kind=k, why=w + '，Jerry 加的', short=n, on=True, own=True))
mine = len([e for e in E if e['on']])
# the outro is the riff of the opening: every beat of it has a tap there, so every beat of it has one here
def add(q, why, on): 
    old = [e for e in E if abs(e['q'] - q) < .2]
    p, v, m, P = mel(q); k = max(m, key=lambda x: (m[x], max(P[x]))) if m else None; d = drums(q)
    w = f"{why} {NM[k]}（{m[k]} 份乐谱都有）" + (f"，同时有{'、'.join(d)}" if d else '')
    if old: old[0].update(on=on, why=w, short=NM[k], kind='m') if on else None; return
    E.append(dict(q=q, t=round(126.9 + T(q), 4), kind='m', why=w, short=NM[k], on=on))
for q, w in ((847, '尾奏，往下走的一串'), (849, '尾奏，往下走的一串'), (851, '尾奏，连复段第二个音'), (854, '尾奏，连复段最高的音'), (857.5, '最后两下的第二下')): add(q, w, True)
for q in (819.5, 820.5, 821.5, 822.5, 823.5, 824.5, 842.5, 844.5, 845.5, 852.5, 853.5, 855.5, 856.5): add(q, '尾奏，夹在两拍中间的音', False)
E.sort(key=lambda e: e['t'])
for e in E: e['s'] = round(carry.second(cut, e['t']), 4)
on = [e for e in E if e['on']]; g = sorted((round(b['s'] - a['s'], 3), a['q'], b['q']) for a, b in zip(on, on[1:]))
print('as Jerry left it', mine, '| now', len(on), 'even' if len(on) % 2 == 0 else 'ODD', '| hollow', len(E) - len(on), '| closest', g[:3], '| longest', g[-4:])
want = sorted([r['s'] for i, r in enumerate(R) if i not in c] + D['added']); have = [e['s'] for e in on]
print('Jerry\'s taps not in the new chart:', [s for s in want if min(abs(s - h) for h in have) > .0015], '| new:', [(e['q'], e['s'], e['why']) for e in on if min(abs(e['s'] - w) for w in want) > .0015])
json.dump(E, open('rows_d.json', 'w'), ensure_ascii=False); json.dump([dict(t=e['t'], why=e['why']) for e in on], open('taps_d.json', 'w'), ensure_ascii=False, indent=0)
