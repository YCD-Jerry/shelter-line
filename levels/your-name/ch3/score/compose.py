# Taps for chapter 3: every syllable that lands on its own note, one voice only in the instrumental parts. Seconds are Jerry's video's.
from sel import *
from collections import Counter
nn3=lambda r:nm(int(round(r['pit']))) if r['pit'] else ''
BREATH={(0,33.33),(0,34.33),(0,65.33),(0,66.33),(1,35.33),(1,43.33),(1,59.67),(1,67.33),   # his
        (2,15.67),(2,31.33),(2,35.67)}                                                              # by the rule
line={}  # line numbers over the whole chapter
def build():
    taps=[];K=[r for r in base()]
    # Jerry's rule for this song: in a quick run every syllable has its tap, only one that is mere breath (no pitch: tsu, ku,
    # sho, chi, shi, su between two others) stays open. Up to his tap 207 these are his own choices, after that the same rule
    for r in K:
        if 'drop' not in r and (r['p'],round(r['g'],2)) in BREATH: r['open']=True
    ln=0;cnt={}
    for r in K:
        if 'drop' in r: continue
        cnt[r['line']]=cnt.get(r['line'],0)+1
        t=bt(r['p'],r['g'])
        near=[x for x in r['m'] if r['pit'] and abs((x-r['pit']+6)%12-6)<1.65]
        r['ok']=bool(near)
        if near: r['pit']=min((x+12*o for x in near for o in range(-2,3)),key=lambda v:abs(v-r['pit']))
        w=f"第 {r['line']+1} 句第 {cnt[r['line']]} 个字"+(f"，唱 {nn3(r)}" if r['pit'] else '')
        w+='，乐谱上就是这个音' if r['ok'] else '，乐谱这一拍写的是 '+'、'.join(nm(x) for x in r['m'][:2]) if r['m'] else '，录音里唱了，钢琴谱没写'
        taps.append(dict(t=round(t+V0,3),why=w,k='w',s=nn3(r),open=bool(r.get('open')),p=p_(r),g=r['g'],line=r['line'],ok=1 if r['ok'] else 2 if r['m'] else 3))
    # instrumental parts
    def riff(p,bs,txt):
        for b in bs:
            t=bt(p,b);L=[n for n in NO[KS[p]] if abs(n[0]-t)<.055 and n[3]>.35];sc=[q for q,_ in SCM.get((p,round(b*6)/6),[])]
            got=[n for n in L if any((n[2]-q)%12==0 for q in sc)]
            if not got and L: n=max(L,key=lambda n:n[3]);taps.append(dict(t=round(t+V0,3),why=f'钢琴换和弦 {nm(n[2])}，录音里有，这份钢琴谱写法不同',k='m',s=nm(n[2]),open=False,p=p,g=b,line=-1));continue
            if not got: print('NOT HEARD',p,b);continue
            top=max(got,key=lambda n:(n[2]%12==11,n[3]));taps.append(dict(t=round(t+V0,3),why=f'{txt} {nm(top[2])}，乐谱、录音都有',k='m',s=nm(top[2]),open=False,p=p,g=b,line=-1))
    riff(0,range(1,8),'钢琴每组三个音的第一个');riff(1,range(0,8),'钢琴每组三个音的第一个')
    riff(3,[88,90,92,94,96,98,100],'钢琴，隔一拍一下')
    # the long note that ends the verse: the voice once, the hits every other beat round it, then the piano up to its top
    taps.append(dict(t=round(bt(1,111)+V0,3),why='没有歌词的一声长音，唱 F#4，只点开头',k='w',s='F#4',open=False,p=1,g=111,line=-1,ok=1))
    riff(1,[114,116,118],'钢琴往上爬')
    dr=[(1,106),(1,108),(1,110)]+[(2,b) for b in (76,79.667,80,80.333,80.667,82.667,83,83.333,83.667,84,84.333,84.667,85,85.333,85.667,86.667,87)]+[(3,b) for b in (.667,1,1.667,2,2.667,3,3.667,4,4.667,5,5.667,6,6.667,7,7.667,8,10)]
    for p,b in dr:
        t=bt(p,b);h=[(v,n,x) for n in('kick','snare','cym') for x,v in DR[KS[p]][n] if abs(x-t)<.055 and v>=.35]
        if not h: print('NO DRUM',p,b);continue
        names=[{'kick':'底鼓','snare':'军鼓','cym':'镲'}[n] for v,n,x in sorted(h,reverse=True)]
        taps.append(dict(t=round(t+V0,3),why='鼓：'+'、'.join(names),k='d',s=names[0],open=(p==2 and b in(83.333,84.333,85.333)),p=p,g=b,line=-1))
    return sorted(taps,key=lambda x:x['t'])
def p_(r): return r['p']
if __name__=='__main__':
    T=build();on=[x for x in T if not x['open']];print(len(T),'on',len(on),Counter(x['k'] for x in on))
    for p in range(4):
        q=[x['t'] for x in on if x['p']==p];d=np.diff(q);print(p,len(q),'min %.3f'%d.min(),'per s %.2f'%(len(q)/(q[-1]-q[0])),'gaps>1.5',[(round(a-C['pieces'][p]['from'],1),round(b-a,1)) for a,b in zip(q,q[1:]) if b-a>1.5])
        run=1;m=[]
        for x,a in zip(d,q[1:]):
            if x<.2: run+=1
            else:
                m.append(run);run=1
        print('   runs',Counter(m+[run]))
    print('sung: score same/other/none',Counter(x['ok'] for x in on if x['k']=='w'),[(x['line'],round(x['g'],2),x['s'],x['why'][-12:]) for x in on if x['k']=='w' and x['ok']==2][:60]);print('lines first why',[x['why'] for x in on if x['line'] in(0,16)][:9])
    json.dump(T,open('taps_all.json','w'),ensure_ascii=False)
