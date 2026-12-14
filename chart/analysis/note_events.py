# 精细音符检测：每个半音轨道找“起音”，分钢琴（陡起+衰减）和弦乐（缓起+持续）
import numpy as np, subprocess, json, sys
SR=22050
raw=subprocess.run(["ffmpeg","-v","error","-i","sep4/htdemucs/ending_mix/other.wav","-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout
x=np.frombuffer(raw,dtype=np.float32); OFF=268.0
# 宽带短窗 flux（钢琴音头的准确时间）
N=512;H=55
win=np.hanning(N)
fr=np.array([np.abs(np.fft.rfft(x[i:i+N]*win)) for i in range(0,len(x)-N,H)])
Lb=np.log1p(100*fr/fr.max())
flux=np.maximum(0,Lb[2:]-Lb[:-2]).sum(1); flux=np.concatenate([np.zeros(2),flux])
Tb=OFF+(np.arange(len(flux))*H+N/2)/SR
np.savez("flux.npz",flux=flux,T=Tb)
# 半音谱（N=4096）
d=np.load("semi4_other.npz"); L=d["L"]; t0=float(d["t0"]); dt=float(d["dt"]); midi=d["midi"]
T=t0+np.arange(len(L))*dt
from scipy.ndimage import uniform_filter1d
Ls=uniform_filter1d(L,5,axis=0)
ev=[]
for k,m in enumerate(midi):
    if m<52: continue
    e=Ls[:,k]
    i=10
    while i<len(e)-60:
        pre=e[i-10:i].mean()
        # 起音：未来 0.3 s 内的峰比之前高出一截
        j=i+np.argmax(e[i:i+60]); rise=e[j]-pre
        if rise>0.35 and e[i+1]-e[i]>0 and e[i]-pre<0.15*rise:
            # 起点：超过 pre+20% rise 的第一帧；10%→90% 的上升时间
            a=i+np.argmax(e[i:j+1]>pre+0.2*rise); b=i+np.argmax(e[i:j+1]>pre+0.9*rise)
            rt=(b-a)*dt
            sus=e[min(len(e)-1,j+80)]-pre  # 峰后 0.4 s 还剩多少
            ev.append(dict(t=round(T[a],3),m=int(m),rise=round(float(rise),2),rt=round(rt,3),sus=round(float(sus/rise),2)))
            i=j+20
        else: i+=1
json.dump(ev,open("ev.json","w"))
print(len(ev))
