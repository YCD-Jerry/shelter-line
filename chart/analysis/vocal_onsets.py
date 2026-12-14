import numpy as np, subprocess, sys
SR=22050
raw=subprocess.run(["ffmpeg","-v","error","-i","sep/htdemucs/shelter_film_version/vocals.wav","-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout
x=np.frombuffer(raw,dtype=np.float32)
OFF=49.638;SPB=0.6
lo,hi=float(sys.argv[1]),float(sys.argv[2])
s0=int((OFF+lo*SPB-1)*SR); s1=int((OFF+hi*SPB+1)*SR); y=x[s0:s1]
N=1024;H=110   # 5 ms
win=np.hanning(N)
fr=np.array([np.abs(np.fft.rfft(y[i:i+N]*win)) for i in range(0,len(y)-N,H)])
# 对数 mel 近似：按对数频率分 40 个带
f=np.fft.rfftfreq(N,1/SR); edges=np.geomspace(80,8000,41)
M=np.stack([fr[:,(f>=edges[k])&(f<edges[k+1])].sum(1) for k in range(40)],1)
L=np.log1p(100*M)
# superflux：和 3 帧前比，前一帧做频率方向最大值滤波
from scipy.ndimage import maximum_filter1d
ref=maximum_filter1d(L,3,axis=1)
fl=np.maximum(0,L[4:]-ref[:-4]).sum(1); fl=np.concatenate([np.zeros(4),fl])
fl=np.convolve(fl,np.ones(3)/3,"same")
t0=s0/SR
mx=np.percentile(fl,99)
for i in range(1,len(fl)-1):
    w=fl[max(0,i-14):i+15]
    if fl[i]==w.max() and fl[i]>0.12*mx:
        t=t0+(i*H+N/2)/SR; bt=(t-OFF)/SPB
        if lo<=bt<=hi: print(f"beat {bt:7.2f}  bar {int(bt//4)+1} b{bt%4+1:5.2f}  strength {fl[i]/mx:4.2f}")
