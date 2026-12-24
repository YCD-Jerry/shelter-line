from inst import *
import scipy.signal as ss
def hits(k,lo,hi,th,H=128):
    y=stem(k,'drums');S=np.abs(librosa.stft(y,n_fft=1024,hop_length=H));fr=librosa.fft_frequencies(sr=22050,n_fft=1024)
    e=np.log1p(30*S[(fr>=lo)&(fr<hi)].mean(0));f=np.maximum(np.diff(e,prepend=e[0]),0);f=np.convolve(f,np.hanning(5)/2,'same');n=np.percentile(f,99.5)
    pk,_=ss.find_peaks(f,height=th*n,distance=int(.07*22050/H));return [(p*H/22050+OF[k],float(f[p]/n)) for p in pk]
DR={k:dict(kick=hits(k,35,130,.3),snare=hits(k,180,2500,.3),cym=hits(k,6000,11000,.3)) for k in 'ABC'}
def lst(p,a,z):
    for bar in range(a,z,4):
        r=[]
        for n in('kick','snare','cym'):
            r.append(n+' '+' '.join(f'{x:.2f}({v:.1f})' for t,v in DR[KS[p]][n] for x in [np.interp(t+V0,BV[PB[p]:PB[p+1]],np.arange(PB[p+1]-PB[p]),-9,999)-bar] if -.1<=x<3.9))
        print(p,bar,' | '.join(r))
if __name__=='__main__':
    lst(2,76,88);lst(3,0,16);lst(1,68,84)
