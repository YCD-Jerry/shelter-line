import numpy as np, json
d=np.load("semi4_other.npz"); L=d["L"]; t0=float(d["t0"]); dt=float(d["dt"]); midi=d["midi"]
fx=np.load("flux.npz"); f=fx["flux"]; T=fx["T"]
mk=json.load(open("marks.json"))
names="C C# D D# E F F# G G# A A# B".split()
sel=midi>=48
def idx(t): return int(round((t-t0)/dt))
res=[]
for t in mk:
    i=idx(t)
    after=L[i+5:i+25][:,sel].mean(0); before=L[i-45:i-15][:,sel].mean(0)
    inc=after-before; k=np.argmax(inc); m=midi[sel][k]
    fi=np.argmin(abs(T-t))
    res.append(dict(t=t,inc=round(float(inc[k]),2,),incsum=round(float(np.maximum(inc,0).sum()),1),note=f"{names[m%12]}{m//12-1}",flux=round(float(f[fi]),1)))
json.dump(res,open("scored.json","w"))
for r in res:
    if 282<r["t"]<299: print(r)
