import json,numpy as np,collections
b=np.load('g2.npz')['beats'];ix=np.arange(len(b));B=lambda t:float(np.interp(t,b,ix))
from shift import notes
SRC={'A':('midi/3318596.mid',-4),'B':('midi/2672912.mid',0),'C':('midi/5261035.mid',-1),'D':('midi/5188146.mid',0)}
SC=collections.defaultdict(lambda:collections.defaultdict(list))
for k,(p,o) in SRC.items():
    for s,e,n in notes(p):SC[round((s+o)*4)/4][k].append((n,e-s))
f,r=np.load('f0.npy');mid=69+12*np.log2(f/440);on=r>.18*np.percentile(r,95)
def sung(q):
    t=float(np.interp(q,ix,b));a=int((t+.03)*100);w=mid[a:a+14][on[a:a+14]];return float(np.median(w)) if len(w)>5 else None
near=lambda x,y,w=.8:min((x-y)%12,(y-x)%12)<w
if __name__=='__main__':
    M=collections.defaultdict(list)
    for fn in('syl.json',):
        for o in json.load(open(fn)):
            a,z=o['win']
            for t,c,k,v in o['r']:
                q=B(t)
                if a+1<q<z-1:M[round(q*4)/4].append((c,k,v,round((q-round(q*4)/4)*313)))
    W={q:max(x) for q,x in M.items()}
    json.dump({str(q):[len(M[q]),*W[q]] for q in sorted(W)},open('wq.json','w'))
    c=collections.Counter();tot=0
    for q,w in W.items():
        if w[0]<.3:continue
        tot+=1;p=sung(q);s=SC.get(q,{});n=sum(any(p and near(x[0],p) for x in v) for v in s.values())
        c[(q%1,'score' if n>=2 else 'one' if n else 'other-note' if s else 'nothing')]+=1
    print(tot,sorted(c.items()))
    off=[w[3] for w in W.values() if w[0]>.5];print('offset ms',np.percentile(off,[10,25,50,75,90]))
    for a,z in((60,130),):
        for q in np.arange(a,z,.25):
            if q in W or q in SC:
                p=sung(q);s=SC.get(q,{});print(q,'W%.2f%s'%(W[q][0],W[q][2] if 0 else '') if q in W else '-----','sung',p and round(p,1),{k:[x[0] for x in v if x[0]>=57] for k,v in sorted(s.items())})
