import json
from ev import hit,W,SC,mel
E=json.load(open('voc.json'));PC='C C# D D# E F F# G G# A A# B'.split()
def v(q,n):return sum(any(x[0]%12==n for x in s) for s in SC.get(q,{}).values())
r=[]
for e in E:
    q=e['q'];n=PC.index(e['n'])
    for d in(-.25,.25):
        a,b=v(q+d,n),v(q,n);wa,wb=W.get(q+d,[0,0])[1],W.get(q,[0,0])[1];fa,fb=hit('vocals',q+d,0,.03),hit('vocals',q,0,.03)
        s=(a-b)/2+(wa-wb)+(fa-fb)*.8
        if (a or wa>.3) and s>-.6:r.append((q,d,e['n'],'score %d:%d word %.2f:%.2f attack %.1f:%.1f'%(a,b,wa,wb,fa,fb),round(s,1)))
for x in r:print(*x)
MOVE={x[0]:x[0]+x[1] for x in r if x[4]>=.1 and x[0] not in(103,739.5)}
o=[]
for e in E:
    if e['q'] in MOVE:
        e['sung_late']=MOVE[e['q']]-e['q'];e['q']=MOVE[e['q']]
        if o and abs(o[-1]['q']-e['q'])<.1:continue
    n=PC.index(e['n']);e['votes']=sum(any(x[0]%12==n for d in(-.25,0,.25) for x in SC.get(e['q']+d,{}).get(k,[])) for k in 'ABCD');o.append(e)
json.dump(o,open('voc.json','w'));print('moved',MOVE,len(o),'printed by',{k:sum(e['votes']==k for e in o) for k in range(5)})
