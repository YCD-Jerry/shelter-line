from match import *
def pool(p,b): return (46,56) if p==0 or (p==1 and b<41.9) else (58,99)
def mel(p,g):
    lo,hi=pool(p,g);return sorted({q for q,_ in SCM.get((p,round(round(g*3)/3*6)/6),[]) if lo<=q<=hi},reverse=True)
def same(a,b): return abs((a-b+6)%12-6)<1.1
def run():
    res=[]
    for l in sorted({o[5] for o in Y}):
        S=[(o,*cb(o[0])) for o in Y if o[5]==l];p=S[0][1];s=[x[2] for x in S];pp=[pit(o[1]) for o,_,_ in S]
        G=np.arange(int(np.floor(min(s)*3))-1,int(np.ceil(max(s)*3))+3);n=len(S);INF=1e9
        def cost(i,g):
            d=(s[i]-g/3+.03)*484;m=mel(p,g/3);hit=pp[i] is not None and any(same(k,pp[i]) for k in m)
            return (d/70)**2-(1.2 if hit else .3 if m else 0)
        c=np.full((n,len(G)),INF);bk=np.zeros((n,len(G)),int)
        for j,g in enumerate(G): c[0,j]=cost(0,g)
        for i in range(1,n):
            best=INF;bj=0
            for j,g in enumerate(G):
                if j and c[i-1,j-1]<best:best=c[i-1,j-1];bj=j-1
                c[i,j]=best+cost(i,g);bk[i,j]=bj
        j=int(c[-1].argmin());path=[]
        for i in range(n-1,-1,-1):path.append(j);j=bk[i,j]
        path=path[::-1]
        for i,(o,_,_) in enumerate(S):
            g=G[path[i]]/3;m=mel(p,g);hit=pp[i] is not None and any(same(k,pp[i]) for k in m);v=o[3][-1] if o[3]!='n' else 'n';pv=(S[i-1][0][3][-1] if S[i-1][0][3]!='n' else 'n') if i else ''
            held=o[3]=='n' or (o[3] in 'aiueo' and i>0 and (o[3]==pv or (pv,o[3]) in(('o','u'),('e','i'))) ) or o[4]=='ー'
            res.append(dict(line=l,i=i,p=p,g=round(g,3),s=round(s[i],2),d=round((s[i]-g)*484),c=o[2],r=o[3],pit=pp[i],hit=hit,held=held,m=m,t0=o[0],t1=o[1]))
    return res
if __name__=='__main__':
    R=run();json.dump(R,open('dp.json','w'))
    for l in sorted({r['line'] for r in R}):
        L=[r for r in R if r['line']==l];p=L[0]['p'];print(l,p,' '.join(f"{r['r']}{'~' if r['held'] else ''}@{r['g']:.2f}{'' if abs(r['d'])<90 else '!%d'%r['d']}{'' if r['hit'] else '-' if r['m'] else '?'}{'' if r['c']>.3 else '*'}" for r in L))
        used={r['g'] for r in L};g=np.arange(L[0]['g'],L[-1]['g']+.01,1/3);print('     score only:',' '.join(f"{x:.2f}:{nm(mel(p,x)[0])}" for x in g if mel(p,x) and min(abs(x-u) for u in used)>.05))
    print(len(R),'hit',sum(r['hit'] for r in R),'held',sum(r['held'] for r in R))
