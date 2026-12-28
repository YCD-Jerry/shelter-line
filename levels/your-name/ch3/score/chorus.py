# The chorus that is played, not sung (beats 371-447 of the whole song): which notes get a tap. Reads the score and the recording.
# S score, R recording (stems of 165-300 s), DR drums; beats are the whole song's. Paths as in the working folder (README.md).
import sys,json,numpy as np,librosa,pretty_midi,soundfile as sf
sys.path.insert(0,'/home/user/shelter-line/levels/your-name/tools')
from cut import steady
BT=steady(np.load('cut/g3.npz')['beats']);nm=lambda q:librosa.midi_to_note(q,unicode=False)
def score(f,k):
    p=pretty_midi.PrettyMIDI(f'scores/os_{f}.mid');return sorted((p.time_to_tick(n.start)/p.resolution/k,p.time_to_tick(n.end)/p.resolution/k,n.pitch,i.name) for i in p.instruments if not i.is_drum for n in i.notes)
N=json.load(open('n_D_other.json'));NB=json.load(open('n_D_bass.json'))
sb=lambda t:float(np.interp(t,BT,np.arange(len(BT))))
import scipy.signal as ss
y=librosa.resample(sf.read('st/D_drums.wav')[0].mean(1),orig_sr=44100,target_sr=22050)
def hits(lo,hi,th,H=128):
    S=np.abs(librosa.stft(y,n_fft=1024,hop_length=H));fr=librosa.fft_frequencies(sr=22050,n_fft=1024);e=np.log1p(30*S[(fr>=lo)&(fr<hi)].mean(0));f=np.maximum(np.diff(e,prepend=e[0]),0);f=np.convolve(f,np.hanning(5)/2,'same');n=np.percentile(f[:int(52*22050/H)],99.5);pk,_=ss.find_peaks(f,height=th*n,distance=int(.07*22050/H));return [(sb(p*H/22050+165),float(f[p]/n)) for p in pk]
DR=dict(K=hits(35,130,.3),S=hits(180,2500,.3),C=hits(6000,11000,.3))
S=[(a+2,e+2,q) for a,e,q,_ in score('3224229',.75)]
R=[(sb(n[0]),n[2],n[3]) for n in N]
ZH=dict(K='底鼓',S='军鼓',C='镲')
def pick():
    T=[]
    for i in range(0,76*3):
        g=i/3;b=371+g;sc=sorted({q for a,e,q in S if abs(a-b)<.12},reverse=True);rec=[(v,q) for a,q,v in R if abs(a-b)<.2 and v>.35]
        same=[q for q in sc if any((q-r)%12==0 for v,r in rec)];mel=[q for q in same if q>=59]
        dr=sorted(((v,n) for n,L in DR.items() for a,v in L if abs(a-b)<.1),reverse=True);d=max([v for v,n in dr if n in 'KS'],default=0)
        q=sc[0] if sc else None;why=None
        if g>=72:
            if i%3==0 and same: why=f'钢琴每组三个音的第一个 {nm(same[0])}，乐谱、录音都有'
        elif i%3==0 and mel: why=f'副歌的主旋律 {nm(mel[0])}，乐谱、录音都有'+('，鼓也落在这里' if d>.9 else '')
        elif i%3==2 and mel and (d>=.6 or q in mel): why=f'副歌的主旋律 {nm(mel[0])}（快接下一拍），乐谱、录音都有'
        elif d>=.95: why='鼓：'+'、'.join(ZH[n] for v,n in dr if v>.45)
        elif i%3==0 and same and dr and dr[0][0]>=.6: why=f'伴奏换音 {nm(same[0])}，乐谱、录音都有，'+ZH[dr[0][1]]+'也落在这里'
        elif i%3==0 and dr and dr[0][0]>=.85: why='鼓：'+'、'.join(ZH[n] for v,n in dr if v>.45)
        if why: T.append((g,why,dr[:1]))
    return T
if __name__=='__main__':
    T=pick();print(len(T))
    for b in range(0,76,4): print(b,' '.join(f"{g-b:.2f}{'d' if w[0]=='鼓' else 'm'}{w.split(' ')[1].split('，')[0].split('（')[0] if ' ' in w else ''}" for g,w,_ in T if b<=g<b+4))
