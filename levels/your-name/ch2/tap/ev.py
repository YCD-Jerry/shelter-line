# everything in the song on a half-beat grid, with evidence from scores and recording
import json,numpy as np,collections,librosa,scipy.signal as ss,os
from fuse import SC,sung,near,b,ix,B
T=lambda q:float(np.interp(q,ix,b));sr=22050;H=128
def flux(name):
    if not os.path.exists(f'fx_{name}.npz'):
        y=librosa.load(f'st/{name}.wav',sr=sr)[0];S=np.abs(librosa.stft(y,n_fft=1024,hop_length=H));fr=librosa.fft_frequencies(sr=sr,n_fft=1024)
        bands={'drums':((35,130),(180,2500),(6000,11000))}.get(name,((60,8000),));o=[]
        for lo,hi in bands:
            e=np.log1p(30*S[(fr>=lo)&(fr<hi)]).mean(0);f=np.maximum(np.diff(e,prepend=e[0]),0);o.append(np.convolve(f,np.hanning(5)/2,'same'))
        rm=librosa.feature.rms(y=y,frame_length=1024,hop_length=H)[0];np.savez(f'fx_{name}.npz',f=np.array(o),r=rm)
    z=np.load(f'fx_{name}.npz');return z['f'],z['r']
FX={k:flux(k) for k in('drums','bass','other','vocals')}
N9={k:[np.percentile(x,99.3) for x in v[0]] for k,v in FX.items()}
def hit(k,q,i=0,w=.035):
    c=int(T(q)*sr/H);d=int(w*sr/H);return float(FX[k][0][i][max(0,c-d):c+d+1].max()/N9[k][i])
def lev(k,q,dur=.13):
    a=int(T(q)*sr/H);return float(FX[k][1][a:a+int(dur*sr/H)].mean()/np.percentile(FX[k][1],95))
W={float(k):v for k,v in json.load(open('wq.json')).items()}
def mel(q):
    s=SC.get(q,{});p=sung(q);c=collections.Counter();P=collections.defaultdict(list)
    for k,v in s.items():
        for n in {x[0]%12 for x in v if x[0]>=57}:c[n]+=1
        for x in v:
            if x[0]>=57:P[x[0]%12].append(x[0])
    v=[n for n in c if p and near(n,p)]
    return p,(max(v,key=lambda n:c[n]),c[max(v,key=lambda n:c[n])]) if v else None,{n:c[n] for n in c},P
if __name__=='__main__':
    import sys
    NM='C C# D D# E F F# G G# A A# B'.split()
    for a,z in [tuple(map(float,x.split('-'))) for x in sys.argv[1:]]:
        for q in np.arange(a,z,.25):
            p,v,c,P=mel(q);w=W.get(q)
            bass={k:min(x[0] for x in s) for k,s in SC.get(q,{}).items() if min(x[0] for x in s)<57}
            if q%.5 and not w and len(c)==0:continue
            print(f'{q:6.2f}',('*' if q%4==0 else ':' if q%1==0 else ' '),'W%.2f'%w[1] if w else '  -  ','V',f'{p:.0f}' if p else '--',f'{lev("vocals",q)*100:3.0f}','sc',f'{NM[v[0]]}{v[1]}' if v else '  ','top',' '.join(f'{max(P[n])}x{k}' for n,k in sorted(c.items(),key=lambda y:-max(P[y[0]]))[:3]).ljust(20),'bs',''.join(f'{NM[x%12]} ' for x in sorted(set(bass.values()))).ljust(8),'K%.1f S%.1f C%.1f O%.1f B%.1f'%(hit('drums',q),hit('drums',q,1),hit('drums',q,2),hit('other',q),hit('bass',q)))
