# drum hits by band, and check of the beat map against them
import librosa,numpy as np,json,scipy.signal as ss
y,sr=librosa.load('st/drums.wav',sr=22050);H=128
S=np.abs(librosa.stft(y,n_fft=1024,hop_length=H));fr=librosa.fft_frequencies(sr=sr,n_fft=1024)
def hits(lo,hi,th):
    e=np.log1p(30*S[(fr>=lo)&(fr<hi)].mean(0));f=np.maximum(np.diff(e,prepend=e[0]),0);f=np.convolve(f,np.hanning(5)/2.0,'same')
    pk,_=ss.find_peaks(f,height=th*np.percentile(f,99.5),distance=int(.07*sr/H));return [(round(p*H/sr,3),round(float(f[p]/np.percentile(f,99.5)),2)) for p in pk]
K=hits(35,130,.3);SN=hits(180,2500,.3);C=hits(6000,11000,.3)
json.dump(dict(kick=K,snare=SN,cym=C),open('drums.json','w'));print('kick',len(K),'snare',len(SN),'cym',len(C),'first',K[:6])
m=np.array(json.load(open('chart.json'))['audio']['map'],float)
for n,h in(('kick',K),('snare',SN)):
    t=np.array([a for a,s in h if s>.5]);b=np.interp(t,m[:,1],m[:,0]);d=(b*2-np.round(b*2))/2*.69*1000
    for a,z in((39,51),(51,63),(63,83),(83,124)):
        q=d[(t>=a)&(t<z)];print(n,a,z,len(q),'median off half-beat ms',round(float(np.median(q))) if len(q) else '-', 'within 40ms',round(float((abs(q)<40).mean()),2) if len(q) else '-')
