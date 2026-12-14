import numpy as np, subprocess, json
SR=22050
raw=subprocess.run(["ffmpeg","-v","error","-i",__import__("sys").argv[1],"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout
x=np.frombuffer(raw,dtype=np.float32)
lo,hi=float(__import__("sys").argv[2]),341.2
y=x if len(__import__("sys").argv)>4 else x[int(lo*SR):int(hi*SR)]
N=4096;H=110
win=np.hanning(N)
fr=np.array([np.abs(np.fft.rfft(y[i:i+N]*win)) for i in range(0,len(y)-N,H)])
f=np.fft.rfftfreq(N,1/SR)
midi=np.arange(36,97)  # C2..C7
S=np.zeros((len(fr),len(midi)))
for k,m in enumerate(midi):
    fc=440*2**((m-69)/12); band=(f>fc*2**(-0.5/12))&(f<fc*2**(0.5/12))
    S[:,k]=fr[:,band].sum(1)
L=np.log1p(50*S/ S.max())
np.savez(__import__("sys").argv[3],L=L,t0=lo+N/2/SR,dt=H/SR,midi=midi)
print(L.shape)
