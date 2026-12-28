# The page where Jerry edits the taps: page/index.html + drafts.js (editor.html: chart/editor/index.html of PR #49)
import json,os
from ev import FX,hit
R=json.load(open('rows_d.json'));cut=json.load(open('ch2_new.json'));B=cut['beats_s']
K={'w':0,'m':1,'d':2}
ev=[[r['s'],r['kind'],r['why'].split('，同时有')[0].replace('Jerry ','你'),r['short']] for r in R]
# drum hits nobody tapped, so that an added tap can name its hit
import carry
from build_time import T
for q in [x/2 for x in range(64,1778)]:
    s=carry.second(cut,126.9+T(q))
    if s is None or s>150:continue
    for a,i,t in(('底鼓',0,.6),('军鼓',1,.7)):
        if hit('drums',q,i)>=t:ev.append([round(s,4),'d',a,a])
ev.sort()
C=dict(id='ch2-d',drop=[i for i,r in enumerate(R) if not r['on']],t=[r['s'] for r in R],k=[K[r['kind']] for r in R],ev=ev,snap=[[b,1] for b in B]+[[round((a+b)/2,4),0] for a,b in zip(B,B[1:])])
C['snap'].sort();open('page/drafts.js','w').write('const CHART='+json.dumps(C,ensure_ascii=False,separators=(',',':'))+';\n')
s=open('editor.html').read()
for a,b in(('<title>梦灯笼谱面修改</title>','<title>前前前世谱面修改</title>'),('梦灯笼 · 改谱面','前前前世 · 改谱面'),('DUR=127.79','DUR=156.88'),("'dream-lantern-'","'your-name-'"),('n=4091181',f"n={os.path.getsize('page/song.mp3')}")):
    assert a in s,a;s=s.replace(a,b)
open('page/index.html','w').write(s);print(len(C['t']),len(C['drop']),len(ev),[k for k in('梦灯笼','408') if k in s])
