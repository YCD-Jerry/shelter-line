import sys,numpy as np,librosa
def load(n):
    z=np.load(f'g{n}.npz'); t=z['beats']; f=lambda h:np.round(t*22050/h).astype(int)
    c=librosa.util.sync(z['C'],f(512),pad=False); m=librosa.util.sync(z['M'],f(256),pad=False); m=m-m.mean(1,keepdims=True); 
    c=c/(np.linalg.norm(c,axis=0)+1e-9); m=m/(np.linalg.norm(m,axis=0)+1e-9); return t,np.vstack([c*1.4,m])      # column i: from beat i to i+1
def look(n,t0,lo,hi,w=32,k=4):
    t,X=load(n); i=int(np.argmin(abs(t-t0))); T=X[:,i:i+w]; r=[]
    for j in range(int(np.argmin(abs(t-lo))),int(np.argmin(abs(t-hi)))):
        if j+w<=X.shape[1]: r.append((float((T*X[:,j:j+w]).sum()/w),j))
    r.sort(reverse=True); print(f'song {n} beat {i} ({t[i]:.2f}s) again at',[(j,round(float(t[j]),2),round(s,2),(j-i)%4) for s,j in r[:k]])
if __name__=='__main__':
    for a in sys.argv[1:]: n,t0,lo,hi=a.split(','); look(n,float(t0),float(lo),float(hi))
