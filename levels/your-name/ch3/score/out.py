import json,sys
sys.path.insert(0,'../../tools')
from compose import *
import carry
cut=C;T=[x for x in build() if carry.second(C,x['t']) is not None]
on=[dict(t=x['t'],why=x['why']) for x in T if not x['open']];op=[dict(t=x['t'],why=x['why']+'（先空着：连着太密）') for x in T if x['open']]
D='../'
w=lambda f,o:open(D+f,'w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False) for x in o)+'\n]\n')
w('taps.json',on);w('taps_open.json',op)
sec=lambda t:round(carry.second(cut,t),3)
t=[sec(x['t']) for x in T];K={'w':0,'m':1,'d':2}
ev=[[s,x['k'],x['why'],x['s'] or '字'] for s,x in zip(t,T)]
used=np.array(t)
for p in range(4):
    a,b=C['pieces'][p]['from'],C['pieces'][p]['to'];k=KS[p]
    for n in NO[k]:
        v=n[0]+V0
        if a<=v<b-.05 and n[3]>=.45 and abs(used-sec(v)).min()>.05: ev.append([sec(v),'h',f'{nm(n[2])}（录音里的伴奏）',nm(n[2])])
    for nme,zh in(('kick','底鼓'),('snare','军鼓')):
        for x,s in DR[k][nme]:
            v=x+V0
            if a<=v<b-.05 and s>.45 and abs(used-sec(v)).min()>.05: ev.append([sec(v),'d',zh,zh])
ev.sort()
B=list(BE);snap=[]
for i in range(len(B)-1):
    for j in range(3): snap.append([round(B[i]+(B[i+1]-B[i])*j/3,3),int(j==0)])
js=dict(id='ch3-a',t=t,k=[K[x['k']] for x in T],drop=[i for i,x in enumerate(T) if x['open']],ev=ev,snap=snap)
open('page/drafts.js','w').write('const CHART='+json.dumps(js,ensure_ascii=False,separators=(',',':'))+';\n')
s=open('editor.html').read()
for a,b in(('梦灯笼谱面修改','火花谱面修改'),('梦灯笼 · 改谱面','火花 · 改谱面'),('127.79','181.54'),("'dream-lantern-'","'your-name-'"),('id 小于 408','id 小于原有的个数'),('n=4091181','n=4364324')):
    assert a in s,a;s=s.replace(a,b)
open('page/index.html','w').write(s)
d=np.diff([y for x,y in zip(T,t) if not x['open']]);print(len(on),len(op),'min gap',d.min().round(3),'max',d.max().round(2),'first/last',t[0],t[-1],'ev',len(ev))
