# Splits the song into drums, bass, other, voice (st/*.wav)
import sys,torch,torchaudio,numpy as np,subprocess,wave
R='hdemucs.pt'  # torchaudio HDEMUCS_HIGH_MUSDB_PLUS weights
torch.set_num_threads(4);SR=44100
x=torch.tensor(np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i','s2.wav','-ar','44100','-ac','2','-f','f32le','-']),'<f4').reshape(-1,2).T.copy())
m=torchaudio.models.hdemucs_high(sources=['drums','bass','other','vocals']);m.load_state_dict(torch.load(R,weights_only=True));m.eval()
n=x.shape[1];mu,sd=x.mean(),x.std();x=(x-mu)/sd
L=10*SR;S=L-2*SR
acc=torch.zeros(4,2,n+2*L);nm=torch.zeros(n+2*L);p=torch.nn.functional.pad(x,(SR,2*L-SR))
w=torch.ones(L);w[:2*SR]=torch.linspace(0,1,2*SR);w[-2*SR:]=torch.linspace(1,0,2*SR)
with torch.inference_mode():
    for i in range(0,n+SR,S):
        e=m(p[None,:,i:i+L])[0];acc[:,:,i:i+L]+=e*w;nm[i:i+L]+=w
o=(acc/nm.clamp_min(1e-4))[:,:,SR:SR+n]*sd
print('residual',float((o.sum(0)-x*sd).norm()/(x*sd).norm()))
for k,s in zip(['drums','bass','other','vocals'],o):
    f=wave.open(f'st/{k}.wav','wb');f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((s.T.clamp(-1,1).numpy()*32767).astype('<i2').tobytes());f.close()
    print(k,round(float(s.pow(2).mean().sqrt()),4))
