from compose import *
T=[x for x in build() if not x['open']];rng=np.random.default_rng(1)
def flux(k,s):
    y=stem(k,s);S=np.log1p(200*librosa.feature.melspectrogram(y=y,sr=22050,n_fft=1024,hop_length=128,n_mels=80,fmin=60));f=np.r_[0,0,np.maximum(S[:,2:]-S[:,:-2],0).mean(0)];h=np.percentile(f,85);return (np.nonzero((f[1:-1]>f[:-2])&(f[1:-1]>=f[2:])&(f[1:-1]>h))[0]+1)*128/22050+OF[k]
P={k:flux(k,'vocals') for k in 'ABC'}
for nme,sel in(('all',lambda x:True),('A',lambda x:x['p']==0),('B',lambda x:x['p']==1),('C',lambda x:x['p']==2),('D',lambda x:x['p']==3)):
    q=[(KS[x['p']],x['t']-V0) for x in T if x['k']=='w' and sel(x)]
    f=lambda sh:np.mean([abs(P[k]-t-sh).min()<.045 for k,t in q])
    print(nme,len(q),'on a sung onset %.2f'%f(0),'shifted %.2f'%np.mean([f(s) for s in (.08,-.08,.24,-.24)]))
