# The page where Jerry edits the taps of the whole song: page/index.html + drafts.js (editor.html: chart/editor/index.html of PR #49).
#   taps.json: ../taps.json, all 836 with their second in the video; rows_e.json: the 422 that came with the whole song (build4.py);
#   ch2_new.json: songs/new/ch2.json. His edits are saved under the id ch2-e; an index in them counts taps.json from 0
import json,os
from ev import hit
import carry
J=json.load(open('taps.json'));N={round(r['t'],3) for r in json.load(open('rows_e.json'))};cut=json.load(open('ch2_new.json'));B=cut['beats_s']
def short(w):
    for a in('旋律 ','唱 ','底鼓','军鼓','吉他'):
        i=w.find(a)
        if i>=0:return a if a[0] in'底军吉' else w[i+len(a):].split('（')[0].split('，')[0].split(' ')[0]
    return '字' if '字' in w else w[:4]
def kind(w):return 'w' if '字' in w or '唱' in w else 'd' if '旋律' not in w and '音' not in w and '鼓' in w else 'm'
R=[(round(carry.second(cut,r['t']),4),kind(r['why']),('新加：' if round(r['t'],3) in N else '')+r['why'].split('，同时有')[0].replace('Jerry ','你'),short(r['why'])) for r in J]
ev=[list(r) for r in R];K={'w':0,'m':1,'d':2}
from build_time import T
for q in [x/2 for x in range(0,1778)]:
    s=carry.second(cut,126.9+T(q))
    if s is None:continue
    for a,i,t in(('底鼓',0,.6),('军鼓',1,.7)):
        if hit('drums',q,i)>=t:ev.append([round(s,4),'d',a,a])
ev.sort()
C=dict(id='ch2-e',drop=[],t=[r[0] for r in R],k=[K[r[1]] for r in R],ev=ev,snap=sorted([[b,1] for b in B]+[[round((a+b)/2,4),0] for a,b in zip(B,B[1:])]))
open('page/drafts.js','w').write('const CHART='+json.dumps(C,ensure_ascii=False,separators=(',',':'))+';\n')
s=open('editor.html').read()
for a,b in(('<title>梦灯笼谱面修改</title>','<title>前前前世谱面修改</title>'),('梦灯笼 · 改谱面','前前前世 · 改谱面（整首）'),('DUR=127.79','DUR=%.2f'%cut['song_s']),("'dream-lantern-'","'your-name-'"),('n=4091181',f"n={os.path.getsize('page/song.mp3')}")):
    assert a in s,a;s=s.replace(a,b)
open('page/index.html','w').write(s);print(len(C['t']),sum('新加' in r[2] for r in R),len(ev),[k for k in('梦灯笼','408') if k in s],{k:sum(r[1]==k for r in R) for k in'wmd'});print(R[:2],R[300:303],R[500:503])
