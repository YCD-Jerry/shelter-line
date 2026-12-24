import json,numpy as np,librosa
W=json.load(open('morae.json'));DD=json.load(open('morae_D.json'));m=np.array(json.load(open('chart.json'))['audio']['map'],float)
S=[]
S+=[(*z,'A') for z in W['Avoc']]+[(*z,'B') for z in W['Bvoc']]+[(*z,'C') for z in W['Cvoc']]
S+=[(*z,'C2') for z in W['Cmix'] if z[1]>83.95]
D={(a,b):r for a,b,_,r in DD}
S+=[(*z,'D1') for z in D[(88.6,99.1)]]+[(*z,'D2') for z in D[(98.4,109.2)]]+[(*z,'D3') for z in D[(109.9,114.9)]]
S.sort(key=lambda z:z[1])
# drop one that lands on the previous one's place (overlap of phrases)
o=[];
for z in S:
    if o and z[1]-o[-1][1]<.045:
        if z[2]>o[-1][2]:o[-1]=z
        continue
    o.append(z)
S=o
y,sr=librosa.load('st/vocals.wav',sr=22050);H=128
f0,vf,vp=librosa.pyin(y,fmin=130,fmax=900,sr=sr,frame_length=2048,hop_length=256);np.savez('f0.npz',f0=f0,vp=vp)
ot,_=librosa.load('st/other.wav',sr=22050)
def flux(x,n=1024):
    M=librosa.feature.melspectrogram(y=x,sr=sr,n_fft=n,hop_length=H,n_mels=80,fmin=60);L=np.log1p(200*M);f=np.maximum(L[:,2:]-L[:,:-2],0).mean(0);return np.r_[0,f,0]
fv=flux(y);fo=flux(ot);np.savez('flux.npz',v=fv,o=fo)
b=np.interp([z[1] for z in S],m[:,1],m[:,0]);c=np.array([z[2] for z in S]);t=np.array([z[1] for z in S])
def peak(tt,f,w=.07):
    a=max(0,int((tt-w)*sr/H));q=f[a:int((tt+w)*sr/H)+1];return (a+int(q.argmax()))*H/sr
pv=np.array([peak(x,fv) for x in t]);print('syllables',len(S),'good',int((c>.3).sum()),'offset align->voice attack ms',np.percentile((pv-t)*1000,[10,25,50,75,90]).round())
for lab,x in(('aligned',t),('attack',pv)):
    b=np.interp(x,m[:,1],m[:,0])
    for g in(4,3):
        e=(b*g-np.round(b*g))/g*680;ph=np.angle(np.exp(2j*np.pi*b*g).mean())/2/np.pi/g*680;R=abs(np.exp(2j*np.pi*b*g)[c>.3].mean());print(lab,'1/%d'%g,'phase ms',round(ph),'lock',round(float(R),2))
    for sec in 'ABCD':
        k=np.array([z[4][0]==sec for z in S])&(c>.3);z=np.exp(2j*np.pi*b[k]*4);print('  ',sec,k.sum(),'lock',round(abs(z.mean()),2),'phase',round(np.angle(z.mean())/2/np.pi/4*680))
json.dump([[round(float(a),3),round(float(p),3),z[2],z[3],z[4]] for a,p,z in zip(t,pv,S)],open('syll.json','w'))
from collections import Counter
print('gaps in lyrics >1.2s',[(round(a,1),round(q,1)) for a,q in zip(t,t[1:]) if q-a>1.2])
