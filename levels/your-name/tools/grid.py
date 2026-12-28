# beats of one song: a tempo that may drift, found on the onset curve; then which beat of four is the bar's first
import sys,numpy as np,librosa
n,bpm=sys.argv[1],float(sys.argv[2]); sr=22050;H=256
y,_=librosa.load(f's{n}.wav',sr=sr,mono=True)
M=librosa.power_to_db(librosa.feature.melspectrogram(y=y,sr=sr,hop_length=H,n_mels=96),ref=np.max); F=np.maximum(0,np.diff(M,axis=1,prepend=M[:,:1]))
o=F.mean(0); lo=F[:14].mean(0)
_,b=librosa.beat.beat_track(onset_envelope=o,sr=sr,hop_length=H,start_bpm=bpm,tightness=400,trim=False); t=b*H/sr
C=librosa.feature.chroma_cqt(y=librosa.effects.harmonic(y),sr=sr,hop_length=512)
np.savez(f'g{n}.npz',beats=t,M=M,o=o,C=C)
d=np.diff(t); print(n,len(t),'bpm',60/np.median(d),'spread',[round(60/np.median(d[i:i+40]),2) for i in range(0,len(d),40)])
cs=librosa.util.sync(C,librosa.time_to_frames(t,sr=sr,hop_length=512)); cs=cs/(np.linalg.norm(cs,axis=0)+1e-9); ch=1-np.sum(cs[:,1:]*cs[:,:-1],axis=0)
L=np.array([lo[max(0,k-2):k+3].max() for k in b])
for s in range(0,len(t)-64,64): print(' beats',s,round(t[s],2),'chord change by phase',[round(ch[s+p:s+64:4].mean(),3) for p in range(4)],'bass',[round(L[s+1+p:s+65:4].mean(),2) for p in range(4)])
