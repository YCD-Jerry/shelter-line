import numpy as np, subprocess
SR=11025
def load(f):
    raw=subprocess.run(["ffmpeg","-v","error","-i",f,"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout
    return np.frombuffer(raw,dtype=np.float32)
OFF=49.638;SPB=0.6
def feats(x):
    # 每 1/4 拍一帧：12 维音高类（chroma）+ 起音强度
    N=2048; F=[]
    fq=np.fft.rfftfreq(N,1/SR); ok=(fq>80)&(fq<4000)
    pc=(np.round(12*np.log2(fq[ok]/261.63))%12).astype(int)
    for k in range(int(100*4*4)):
        t=OFF+k*SPB/4; a=int(t*SR)
        if a+N>len(x): break
        S=np.abs(np.fft.rfft(x[a:a+N]*np.hanning(N)))[ok]
        c=np.bincount(pc,weights=S,minlength=12); c=c/(np.linalg.norm(c)+1e-9)
        F.append(c)
    return np.array(F)
V=feats(load("sep/htdemucs/shelter_film_version/vocals.wav"))
M=feats(load(r"C:/Users/ycd_1/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/scratch-workspaces/8ed52497-70aa-44fa-9905-76f012b0bf9f/59f74a91-f515-435e-82e5-751b6c46dbff/scratch-2026-12-12-a477cc/shelter-line/audio/shelter_film_version.mp3"))
def sim(F,b1,b2,n):
    a=F[(b1-1)*16:(b1-1+n)*16]; b=F[(b2-1)*16:(b2-1+n)*16]
    return float(np.mean(np.sum(a*b,1)))
cands={33:[1,9,25],41:[1,9,25],49:[17,25,1,9],57:[25,17,49],65:[1,9,17,25,49,57],73:[1,9,33,41],81:[1,9,33,41],89:[25,57,17,49]}
for tgt,srcs in cands.items():
    print(f"bars {tgt}-{tgt+7}:", "  ".join(f"vs {s}-{s+7}: vocal {sim(V,tgt,s,8):.2f} mix {sim(M,tgt,s,8):.2f}" for s in srcs))
# 基准：完全不相关段落的相似度大概多少
print("baseline 17 vs 1:",round(sim(V,17,1,8),2), " 25 vs 9:",round(sim(V,25,9,8),2))
np.save("pitch/barfeat_vocal.npy",V); np.save("pitch/barfeat_mix.npy",M)
