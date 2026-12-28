# Lines each score up with the recording: which score beat is which beat of the song
import sys,mido,numpy as np
def notes(f):
    m=mido.MidiFile(f);N=[]
    for t in m.tracks:
        a=0;on={}
        for e in t:
            a+=e.time
            if e.type=='note_on' and e.velocity and e.channel!=9: on[e.note]=a
            elif e.type in('note_off','note_on') and getattr(e,'channel',9)!=9 and e.note in on:N.append((on.pop(e.note)/m.ticks_per_beat,a/m.ticks_per_beat,e.note))
    return sorted(N)
if __name__=='__main__':
    import librosa;y=librosa.load('s2.wav',sr=22050)[0];C=librosa.feature.chroma_cqt(y=librosa.effects.harmonic(y),sr=22050,hop_length=512)
    t=np.load('g2.npz')['beats'];fps=22050/512
    # half-beat chroma of the recording
    h=np.interp(np.arange(0,len(t)*2-1)/2,np.arange(len(t)),t);R=np.array([C[:,int(a*fps):max(int(b*fps),int(a*fps)+1)].mean(1) for a,b in zip(h[:-1],h[1:])]);R=R-R.mean(0);R/=np.linalg.norm(R,axis=1)[:,None]+1e-6
    for f in sys.argv[1:]:
        N=notes(f);L=int(max(n[1] for n in N)*2)+1;S=np.zeros((L,12))
        for a,b,p in N:S[round(a*2):max(round(a*2)+1,round(b*2)),p%12]+=1
        S=S-S.mean(0);S/=np.linalg.norm(S,axis=1)[:,None]+1e-6
        out=[]
        for i in range(0,L-32,64):
            s=S[i:i+64];best=[]
            for k in range(-60,80):
                a=i+k
                if a<0 or a+len(s)>len(R):continue
                best.append(((s*R[a:a+len(s)]).sum(1).mean(),k/2))
            best.sort(reverse=True);out.append((i//2,best[0][1],round(float(best[0][0]),2),best[1][1]))
        print(f,out)
