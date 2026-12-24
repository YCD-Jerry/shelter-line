from match import *
import soundfile as sf,librosa
NO={k:json.load(open(f'n_{k}_other.json'))+json.load(open(f'n_{k}_bass.json')) for k in 'ABC'}
ST={}
def stem(k,s):
    if (k,s) not in ST:ST[(k,s)]=librosa.resample(sf.read(f'st/{k}_{s}.wav')[0].mean(1),orig_sr=44100,target_sr=22050)
    return ST[(k,s)]
def bt(p,b): B=BV[PB[p]:PB[p+1]];return float(np.interp(b,np.arange(-1,len(B)+1),np.r_[2*B[0]-B[1],B,2*B[-1]-B[-2]]))-V0
KS='ABCC'
def show(p,a,z):
    k=KS[p]
    for bar in range(a,z,4):
        t0,t1=bt(p,bar),bt(p,bar+4);r=[]
        for s in('vocals','drums','bass','other'):
            y=stem(k,s);r.append(' '.join('%3d'%(1000*np.sqrt((y[int((bt(p,bar+j)-OF[k])*22050):int((bt(p,bar+j+1)-OF[k])*22050)]**2).mean())) for j in range(4)))
        L=sorted((n[0],n[2],n[3]) for n in NO[k] if t0-.05<=n[0]<t1-.05)
        print(p,bar,'%.2f'%(t0+V0),'| voc',r[0],'| dr',r[1],'| ba',r[2],'| ot',r[3]);print('    ',' '.join(f'{(x-t0)/(t1-t0)*4:.2f}:{nm(q)}' for x,q,v in L if v>.4)[:330])
if __name__=='__main__':
    show(0,0,12);print();show(1,0,8);show(1,68,72);print();show(2,0,4);show(2,68,88);print();show(3,0,12);show(3,76,112)
