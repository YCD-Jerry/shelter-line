# Every tap with its second in Jerry's video and its reason; what was left out stays offered
import json,numpy as np,collections,sys
import cutx,carry
from ev import FX,hit,lev,mel,SC
b=np.load('g2.npz')['beats'];st=cutx.steady(b);ix=np.arange(len(b));T=lambda q:float(np.interp(q,ix,st))
print('steady vs measured, worst ms in the kept parts',max(abs(st[i]-b[i])*1000 for a,z in((32,296),(560,576),(722,826),(842,858)) for i in range(a,z)).round(1))
E=json.load(open('voc.json'));P={x['q']:x for x in json.load(open('pick.json'))};cut=json.load(open('ch2.json'))
nice=lambda n:n.replace('#','♯')
import pick
rows=[]
for i,l in enumerate(pick.L):
    for j,e in enumerate(l):
        y=pick.imp(l,j)[1];n=nice(e['n'])
        w=(f"第 {i+1} 句第 {j+1} 个字，唱 {n}" if e['w'] else f"第 {i+1} 句，人声的音 {n}")+f"（{e['votes']} 份乐谱都有）"+('，'+'、'.join(y) if y else '')
        rows.append(dict(q=e['q'],kind='w' if e['w'] else 'm',why=w,short=n,on=e['q'] in P))
NM='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split()
def inst(q,what,on=True):
    s=SC.get(q,{});top=collections.Counter(max(x[0] for x in v) for v in s.values());m=max(top,key=lambda k:(top[k],k)) if top else None
    n=NM[m%12] if m else '';k=sum(any(x[0]%12==m%12 for x in v) for v in s.values()) if m else 0
    dr=[a for a,i,t in(('底鼓',0,.6),('军鼓',1,.7),('镲',2,.8)) if hit('drums',q,i)>=t]
    if what=='鼓' and not dr:
        if on:print('no drum at',q)
        return
    rows.append(dict(q=q,kind='d' if what=='鼓' else 'm',short=(dr[0] if what=='鼓' else n),on=on,
      why=(f"{what}{' '+n+f'（{k} 份乐谱都有）' if n and what!='鼓' else ''}" if what!='鼓' else '鼓：'+'、'.join(dr))+(f"，同时有{'、'.join(dr)}" if dr and what!='鼓' else '')))
C,M='前奏连复段，换和弦的重音','前奏连复段，旋律的最高音'
for q,w in[(38,M),(40,C),(41.5,C),(43,C),(46,C),(48,C),(49.5,C),(51,C),(52,M),(54,M),(56,C),(57.5,C),(59,C),(60,M)]:inst(q,w)
inst(62,'鼓')
for q in(35,36,37,39,42,44,45,47,50,53,55,57,58):inst(q,'前奏连复段的旋律',False)
for q in(723,724,726,728,730,732,734,735.5):inst(q,'鼓')
for q in(725,727,729,731):inst(q,'鼓',False)
C,M='尾奏连复段，换和弦的重音','尾奏连复段，旋律'
for q,w in[(818,C),(819.5,C),(821,C),(824,M),(842,C),(843.5,C),(845,C),(846,'尾奏最高的音'),(848,'尾奏最高的音'),(850,'最后一个和弦'),(852,M),(853,M),(856,M),(857,'最后一个音')]:inst(q,w)
inst(854.5,'鼓')
for q in(820,822,823,825,844,853.5):inst(q,M,False)
rows.sort(key=lambda r:r['q'])
qs=[r['q'] for r in rows];assert len(qs)==len(set(qs)),[q for q,c in collections.Counter(qs).items() if c>1]
for r in rows:
    r['t']=round(126.9+T(r['q']),4);s=carry.second(cut,r['t']);r['s']=None if s is None else round(s,4)
bad=[r['q'] for r in rows if r['s'] is None];print('outside the cut',bad);rows=[r for r in rows if r['s'] is not None]
on=[r for r in rows if r['on']];s=np.array([r['s'] for r in on]);g=np.diff(s)
print('taps',len(on),'offered',len(rows)-len(on),'words',sum(r['kind']=='w' for r in on),'notes',sum(r['kind']=='m' for r in on),'drums',sum(r['kind']=='d' for r in on),'| no reason',[r['q'] for r in on if not r['why'] or not r['short']])
print('min gap',g.min().round(3),'under .3 s',int((g<.3).sum()),'gaps over 1.8 s',[(round(float(a),1),round(float(x),1)) for a,x in zip(s,g) if x>1.8])
run=1;R=[]
for i,x in enumerate(g):
    if x<.33:run+=1
    else:R.append((run,round(float(s[i]),1)));run=1
print('longest runs one beat apart',sorted(R,reverse=True)[:5])
# is something really struck there in the recording? within 40 ms, against taps shifted at random
def on_attack(sh,kinds):
    z=[]
    for r in on:
        if r['kind'] not in kinds:continue
        c=[]
        for k in(('vocals',) if kinds=='w' else ('drums','other','bass')):
            f=FX[k][0];t=T(r['q'])+sh;a=int(t*22050/128);c.append(max(float(x[max(0,a-7):a+8].max()/np.percentile(x,97)) for x in f))
        z.append(max(c))
    return np.mean(np.array(z)>1)
for k in('w','md'):print(k,'on a real attack',round(on_attack(0,k),2),'shifted at random',round(np.mean([on_attack(d,k) for d in np.random.default_rng(1).uniform(.05,.11,20)]),2))
json.dump(rows,open('rows.json','w'),ensure_ascii=False)
json.dump([dict(t=r['t'],why=r['why']) for r in rows if r['on']],open('taps.json','w'),ensure_ascii=False,indent=0)
