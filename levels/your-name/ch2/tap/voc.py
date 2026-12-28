# sung landings: a syllable heard in the voice AND the note the scores print there
import json,numpy as np
from ev import mel,lev,hit,T,W,SC
NM='C C# D D# E F F# G G# A A# B'.split()
KEEP=[(32,296),(560,576),(722,826),(842,889)]
def events():
    o=[]
    for a,z in KEEP:
        for q in np.arange(a,z,.5):
            q=float(q);p,v,c,P=mel(q);l=lev('vocals',q)
            if l<.22 or not p: continue
            w=None
            for d in(0,-.25,.25):
                x=W.get(q+d)
                if x and x[1]>=.3 and (d==0 or W.get(q,[0,0])[1]<.3) and (w is None):w=(x[1],d)
            # a note counts when two scores print the pitch that is really sung
            n=v if v and v[1]>=2 else None
            if not n and w and c:
                m=max(c,key=lambda k:c[k])
                if c[m]>=3 and min((m-p)%12,(p-m)%12)<1.7:v=(m,c[m]);n=v
            if a==560: n=(max(c,key=lambda k:c[k]),max(c.values())) if c and max(c.values())>=3 else None; w=None
            if not n and not(w and v): continue
            r=lev('vocals',q-.22,.05);o.append(dict(q=q,p=round(p,1),n=NM[(n or v)[0]],votes=(n or v)[1],w=w,l=l,rise=l-r,fx=hit('vocals',q,0,.05)))
    # quarter-place words used for two notes: keep the nearer
    r=[]
    for e in o:
        if r and e['q']-r[-1]['q']<=.5 and not e['w']:
            if e['n']==r[-1]['n'] : continue        # held vowel
        r.append(e)
    return r
if __name__=='__main__':
    E=events();json.dump(E,open('voc.json','w'))
    print(len(E),'with word',sum(bool(e['w']) for e in E),'note only',sum(not e['w'] for e in E))
    # lines: a rest of two beats or more
    L=[[]]
    for e in E:
        if L[-1] and e['q']-L[-1][-1]['q']>=2:L.append([])
        L[-1].append(e)
    for i,l in enumerate(L):print(i+1,' '.join(f"{e['q']:g}{'' if e['w'] else '~'}{e['n']}{e['l']*100:.0f}" for e in l))
