import numpy as np,librosa,json
sr=22050;y=librosa.load('st/vocals.wav',sr=sr)[0]
S=np.abs(librosa.stft(y,n_fft=1024,hop_length=220));M=librosa.feature.melspectrogram(S=S**2,sr=sr,n_mels=40);L=np.log10(M+1e-3)
d=np.maximum(L[:,3:]-L[:,:-3],0).mean(0);rms=np.sqrt((S**2).mean(0));T=lambda x:int(x*sr/220)
def a(t): return d[T(t-.07):T(t+.07)].max()
def dip(t): return 20*np.log10((rms[T(t):T(t+.08)].max()+1e-6)/(rms[T(t-.10):T(t)+1].min()+1e-6))
s=open('/home/user/sampling-page/drafts.js').read();C=json.JSONDecoder().raw_decode(s[s.index('const CHART=')+12:])[0]
f0=np.load('f0.npz')['f0'];mid=69+12*np.log2(f0/440)
on=[t for j,(t,k) in enumerate(zip(C['t'],C['k'])) if k==0 and j not in C['drop']]
A=np.array([a(t) for t in on]);D=np.array([dip(t) for t in on]);pr=lambda v,X:round(float((X<v).mean()*100))
for n,ts in(('Jerry cut',[37.639,40.431,83.606,89.672,103.989]),('Jerry kept/added',[92.895,37.465,40.256,83.775]),('to judge',[107.875,107.706,95.065,96.409,48.455,49.841,44.271,78.216,67.423,64.726,64.052,103.652])):
    print(n,[(t,'attack pct',pr(a(t),A),'dip pct',pr(dip(t),D)) for t in ts])
print('lowest attack among kept',[(on[i],pr(A[i],A),pr(D[i],D)) for i in np.argsort(A)[:18]])
