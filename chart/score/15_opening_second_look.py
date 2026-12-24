"""Second look at the opening (Jerry, 2026-12-24: "尤其是前奏中后段"). Builds the next base chart for the editing page.

usage: python 15_opening_second_look.py live_drafts.js jerry_edits.json out_drafts.js out_taps.json

Jerry's own edits are baked in untouched. Then four notes that were missed go in. Each one has a clear pick
attack in the recording (900-7000 Hz, 1 = the 99th percentile) AND a second witness.
"""
import json,sys
live,edits,out,taps=sys.argv[1:5]
s=open(live,encoding='utf8').read();i=s.index('const CHART=')+12;C,n=json.JSONDecoder().raw_decode(s[i:])
E=json.load(open(edits));cut=set(E['cut']);mv={m['id']:m['to'] for m in E['moved']}
NEW=[(14.52,'新加：主旋律 A♭4（G4、A♭4、E♭5 三个音里漏掉的中间那个，录音里很响，乐谱也有）','A♭4'),
     (17.17,'新加：低音 B♭3（拨弦很清楚，乐谱也有，往下走到 17.88 的和弦）','B♭3'),
     (18.64,'新加：主旋律 E♭（和你在 6.86、7.06、7.24 秒留的三下是同一句，这里漏了第三下）','E♭'),
     (22.77,'新加：换和弦的重拍 E♭3（进唱词前最后一下扫弦，前奏里没打的音中最响）','E♭3')]
HOLLOW=[(17.48,'伴奏或装饰音 A♭3（录音里有，乐谱也有）','A♭3')]
rows=[]
for k,t in enumerate(C['t']):
    if k in cut and abs(t-17.59)<.001: continue          # the same note, written 0.1 s late: offered again at 17.48
    rows.append((mv.get(k,t),C['k'][k],k in cut))
ev=[e for e in C['ev'] if abs(e[0]-17.59)>.001 or 'A♭3' not in e[3]]
near=lambda t:min((abs(e[0]-t),e[1]) for e in ev)
for t in E['added']: rows.append((t,{'w':0,'d':2}.get(near(t)[1],1) if near(t)[0]<.05 else 1,False))
if 85.127 in E['added']: ev.append([85.127,'m','你放的 伴奏重拍（录音里 85.15 秒有很强的起音，正在拍子上）','伴奏'])
for t,why,nm in NEW: rows.append((t,1,False));ev.append([t,'m',why,'新 '+nm])
for t,why,nm in HOLLOW: rows.append((t,1,True));ev.append([t,'m',why,nm])
rows.sort();ev.sort(key=lambda e:e[0])
snap=sorted(C['snap']+[[t,0] for t,_,_ in NEW+HOLLOW])
D=dict(C,id='chart-d',t=[r[0] for r in rows],k=[r[1] for r in rows],drop=[j for j,r in enumerate(rows) if r[2]],ev=ev,snap=snap)
open(out,'w',encoding='utf8').write(s[:i]+json.dumps(D,ensure_ascii=False,separators=(',',':'))+s[i+n:])
on=[r for r in rows if not r[2]]
json.dump({'song':'ch1.mp3','source':'edits up to %d + opening second look'%E['at'],'taps':[{'t':t,'kind':['voice','instrument','drum'][k]} for t,k,_ in on]},open(taps,'w'),indent=0)
bad=[t for t,_,_ in on if near(t)[0]>.05];gap=[round(b[0]-a[0],3) for a,b in zip(on,on[1:])]
print('on',len(on),'hollow',len(D['drop']),'without a reason',bad,'smallest gap',min(gap));print('opening',[t for t,_,_ in on if t<23.6])
