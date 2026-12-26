from cmp import *
import collections
Y=json.load(open('syl_private.json'));F={k:np.load(f'f0_{k}.npz') for k in 'ABC'};OF={'A':26,'B':118,'C':420}
def cb(t):  # s3 second -> cut beat (global float)
    v=t+V0
    for i,p in enumerate(C['pieces']):
        if p['from']-.3<=v<p['to']+.2:
            B=BV[PB[i]:PB[i+1]];return i,float(np.interp(v,np.r_[B[0]-.484,B,B[-1]+.484],np.arange(-1,len(B)+1)))
    return None
def pit(t,w=.09):
    k='A' if t<70 else 'B' if t<180 else 'C';f=F[k]['f'];a=int((t+.02-OF[k])*100);z=f[a:a+int(w*100)];z=z[~np.isnan(z)]
    return float(np.median(69+12*np.log2(z/440))) if len(z)>3 else None
SCM=collections.defaultdict(list)
for x,e,q,*_ in N:
    for p in off:
        for a,b,o in off[p]:
            if a-.02<=x-o<b-.02: SCM[(p,round((x-o)*6)/6)].append((q,e-x))
if __name__=='__main__':
    r=[]
    for o in Y:
        z=cb(o[1])
        if z: r.append((z[0],z[1],*o))
    for p in range(4):
        b=np.array([x[1] for x in r if x[0]==p and x[4]>.3]);b0=np.array([cb(x[2])[1] for x in r if x[0]==p and x[4]>.3])
        for nme,bb in(('vowel',b),('start',b0)):
            z=np.exp(2j*np.pi*bb*3).mean();print(p,nme,len(bb),'triplet lock %.2f phase ms %.0f'%(abs(z),np.angle(z)/2/np.pi*484/3),'half lock %.2f'%abs(np.exp(2j*np.pi*bb*2).mean()))
    for x in r:
        p,b=x[0],x[1];q=round((b-.12)*3)/3;pp=pit(x[2]);n=SCM.get((p,round(q*6)/6),[])
        hit=pp is not None and any(abs((k-pp+6)%12-6)<1.1 for k,_ in n)
        print(x[7],p,f'{b:.2f}',f'{q:.2f}',x[5],x[4],nm(round(pp)) if pp else '-','OK' if hit else 'no',' '.join(nm(k) for k,_ in sorted(n,reverse=True)[:4]))
