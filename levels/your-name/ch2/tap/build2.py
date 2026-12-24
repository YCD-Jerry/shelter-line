# The second chart: Jerry's own edits of the first one kept to the last tap, carried into the new cut, and the new part tapped the way Jerry taps.
#   python build2.py ch2_new.json ch2_old.json     (rows.json: the first chart; jerry_edits.json: what the page saved)
import json,collections,sys
import carry
from build_time import T
from ev import mel,lev,hit,B,W,SC
cut=json.load(open(sys.argv[1]));old=json.load(open(sys.argv[2]))
R=json.load(open('rows.json'));D=json.load(open('jerry_edits.json'));c=set(D['cut']);mv={m['id']:m['to'] for m in D['moved']}
NM='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split()
def video(s):                                    # second of the old cut -> second in the video
    p=[p for p in old['pieces'] if p['at']<=s+.03][-1];return s-p['at']+p['from']-carry.LEAD
def drums(q):return [a for a,i,t in(('底鼓',0,.6),('军鼓',1,.7),('镲',2,.8)) if hit('drums',q,i)>=t]
def reason(q):                                   # for the taps Jerry put there: what stands at that place
    z=round(q*4)/4;p,v,n,P=mel(z);d=drums(z);w=W.get(z) or W.get(z-.25) or W.get(z+.25)
    k=max(n,key=lambda x:(n[x],max(P[x]))) if n else None
    if p and lev('vocals',z)>.3 and (w or v):return 'w',f"人声的字，唱 {NM[int(round(p))%12]}"+(f"（{v[1]} 份乐谱都有）" if v else ''),NM[int(round(p))%12]
    if k is not None and n[k]>=2:return 'm',f"旋律 {NM[k]}（{n[k]} 份乐谱都有）",NM[k]
    if d:return 'd','鼓：'+'、'.join(d),d[0]
    return None
E=[]
LONG=('w','一个长音的中间，唱 D♯（字落在 0.22 秒前）','D♯')
KEPT=lambda q:q<576
for i,r in enumerate(R):
    if not KEPT(r['q']):continue
    if i in mv and i not in c:
        t=video(mv[i]);k=reason(B(t-126.9)) or ('m','','?');E.append(dict(q=round(B(t-126.9),2),t=round(t,4),kind=k[0],why=k[1]+'，Jerry 挪到这里',short=k[2],on=True,own=True))
    else:E.append(dict(q=r['q'],t=r['t'],kind=r['kind'],why=r['why'],short=r['short'],on=i not in c))
for s in D['added']:
    t=video(s);assert t<308.9;k=reason(B(t-126.9)) or (LONG if abs(B(t-126.9)-200.69)<.1 else ('m','','?'));E.append(dict(q=round(B(t-126.9),2),t=round(t,4),kind=k[0],why=k[1]+'，Jerry 加的',short=k[2],on=True,own=True))
own=len([e for e in E if e['on']]);
# the passage at 1:24, played to its end: one sung tune of 32 beats, five times
votes=lambda q:{k:n for k,n in mel(q)[2].items() if NM[k] in('F♯','D♯','C♯','B','E')}
cyc=collections.defaultdict(collections.Counter)
for h in range(0,320):
    q=560+h/2
    if lev('vocals',q)>.12:cyc[h%64].update({k:n for k,n in votes(q).items() if n>=3})
place={h:x.most_common(1)[0][0] for h,x in cyc.items() if x}
LAST={2:'F♯',6:'D♯',7:'C♯',8:'B',10:'F♯'}                # the fifth time is sung differently: one figure of 8 beats, four times
new=[]
for h in range(320):
    q=560+h/2;v=votes(q);k=place.get(h%64) if h<256 else next((x for x in range(12) if NM[x]==LAST.get(h%16)),None)
    if k is None or v.get(k,0)<2 or lev('vocals',q)<.12:continue
    if q<576:
        if not any(abs(e['q']-q)<.3 for e in E):new.append(dict(q=q,kind='m',why=f"人声的音 {NM[k]}（{v[k]} 份乐谱都有）",short=NM[k],on=False))
        continue
    new.append(dict(q=q,kind='m',why=f"人声的音 {NM[k]}（{v[k]} 份乐谱都有）",short=NM[k],on=True,r=(h//64)+1))
n=0
for e in new:
    if e['on']:n+=1;e['why']=f"1:24 这段第 {e.pop('r')} 遍，"+e['why']
def inst(q,what,on=True):
    p,v,m,P=mel(q);d=drums(q)
    if what=='鼓':
        if not d:print('no drum',q);return
        new.append(dict(q=q,kind='d',why='鼓：'+'、'.join(d),short=d[0],on=on))
    else:
        k=max(m,key=lambda x:(m[x],max(P[x])));new.append(dict(q=q,kind='m',why=f"{what} {NM[k]}（{m[k]} 份乐谱都有）"+(f"，同时有{'、'.join(d)}" if d else ''),short=NM[k],on=on))
for q,k in((69.5,'F♯'),(152,'F♯'),(184,'C♯'),(200,'D♯'),(226,'F♯'),(257,'F♯')):   # sung and printed, but missed in chart a
    assert not any(abs(e['q']-q)<.2 for e in E),q
    new.append(dict(q=q,kind='w',why=f'上次漏掉的字，唱 {k}（乐谱都有）',short=k,on=False))
inst(624,'乐队全部进来，和弦')

for q in(721.5,723,724,726,727,728,729,730,731,732,734,735.5):inst(q,'鼓')
for q in range(818,826):inst(q,'尾奏，旋律')          # Jerry taps the same riff in the opening on every beat
for q in(842,843,843.5,844,845,846,848):inst(q,'尾奏，旋律')
inst(850,'最后一个和弦')
for q in(852,853,855,856):inst(q,'尾奏，旋律')
inst(857,'最后一个音');inst(854,'尾奏，旋律',False);inst(854.5,'鼓',False)
for e in new:e['t']=round(126.9+T(e['q']),4)
E+=new;E.sort(key=lambda e:e['t'])
for e in E:
    s=carry.second(cut,e['t']);assert s is not None,e;e['s']=round(s,4)
on=[e for e in E if e['on']];g=[(round(b['s']-a['s'],3),a['q'],b['q']) for a,b in zip(on,on[1:])]
print('Jerry\'s part',own,'taps; all',len(on),'hollow',len(E)-len(on),'even' if len(on)%2==0 else 'ODD','| no reason',[(e['q'],e['why']) for e in on if e['short']=='?'])
print('closest',sorted(g)[:5],'longest gaps',sorted(g)[-5:])
for e in E:
    if e.get('own'):print('  ',e['q'],e['s'],e['why'])
want=sorted([r['s'] if i not in mv else mv[i] for i,r in enumerate(R) if i not in c and r['q']<576]+D['added']);got=[e['s'] for e in on if e['q']<576];print('kept as Jerry left them:',len(want),len(got),'worst ms',round(max(abs(a-b) for a,b in zip(want,got))*1000,1))
json.dump(E,open('rows_b.json','w'),ensure_ascii=False);json.dump([dict(t=e['t'],why=e['why']) for e in on],open('taps_b.json','w'),ensure_ascii=False,indent=0)
print([ (e['q'],e['short']) for e in on if 576<=e['q']<626])
