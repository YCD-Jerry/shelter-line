import numpy as np, json, sys
from scipy.ndimage import median_filter, uniform_filter1d
fx=np.load("flux.npz"); f=fx["flux"]; T=fx["T"]; dt=T[1]-T[0]
f=uniform_filter1d(f,3)
k=float(sys.argv[1]); gap=float(sys.argv[2])
base=median_filter(f,int(3/dt))+1e-6
r=f/base
g=int(gap/dt); out=[]
for i in range(g,len(f)-g):
    if r[i]>=k and f[i]==f[i-g:i+g+1].max(): out.append(round(float(T[i]),3))
json.dump(out,open("marks.json","w"))
print(len([x for x in out if x>277.6]))
