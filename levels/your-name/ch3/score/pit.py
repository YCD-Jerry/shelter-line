import sys,librosa,soundfile as sf,numpy as np
k=sys.argv[1];y=sf.read(f'st/{k}_vocals.wav')[0].mean(1);y=librosa.resample(y,orig_sr=44100,target_sr=16000)
f,v,p=librosa.pyin(y,fmin=90,fmax=700,sr=16000,frame_length=1024,hop_length=160,resolution=.2)
rms=librosa.feature.rms(y=y,frame_length=1024,hop_length=160)[0]
np.savez(f'f0_{k}.npz',f=np.where(v,f,np.nan),p=p,rms=rms)
