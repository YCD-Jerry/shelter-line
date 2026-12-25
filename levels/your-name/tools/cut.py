# Joins pieces of a song on its own bar lines. PLAN: [first beat, last beat) in the song's beat list; None: from its very start,
# to its very end. START: the second at which each song begins in Jerry's video.
# Run it in a folder of your own with sN.wav, one per song (the songs are never in the repo):
#   ffmpeg -ss <START> -t <length> -i video.mp4 -vn -ar 44100 sN.wav     lengths: 281, 528.5, 197, 340
#   python grid.py 2 191.4; python grid.py 3 123; python grid.py 4 84; python grid.py 5 84     (the beats: gN.npz)
#   mkdir out; python cut.py                                                             (out/chN.wav, out/chN.json)
# sim.py finds where a section comes back: a join is not heard where the music on both sides of it is alike.
import sys,json,numpy as np,soundfile as sf
SR=44100
PLAN={2:[(None,None)],3:[(59,131),(251,447),(876,964),(980,None)],4:[(5,None,33),(4,73,101),(4,133,153),(5,281,None)]}        # chapter 4: a third number in front says out of which song, it is two versions of one song made into one
# (chapter 2 is the whole song since 2026-12-25, without a join)
# (song 5 opens with the voice alone: it sings LATE behind the beats found there, up to beat `until`, and the breath before the next line must not be heard: that line is cut away)
LATE={5:dict(until=33,s=0.145,hush=1160.72)}
START={2:126.9,3:407.0,4:939.0,5:1136.0}
def steady(t):                      # the measured beats, with the jitter of the measuring taken out (a line through the nine nearest)
    r=t.copy()
    for i in range(len(t)):
        a,b=max(0,i-6),min(len(t),i+7); k=np.arange(a,b); d=t[a:b]; p=np.polyfit(k,d,1); q=abs(np.polyval(p,k)-d)<0.03
        if q.sum()>4: p=np.polyfit(k[q],d[q],1)
        r[i]=np.polyval(p,i)
    return r
def make(n,plan):
    src={}
    def song(k):
        if k not in src:
            y,t=sf.read(f's{k}.wav')[0],steady(np.load(f'g{k}.npz')['beats']); L=LATE.get(k)
            if L: t[:L['until']+1]+=L['s']; h=int((L['hush']-START[k])*SR); f=int(0.06*SR); e=int((t[L['until']]+0.1)*SR); y=y.copy(); y[h-f:h]*=np.linspace(1,0,f)[:,None]; y[h:e]=0
            src[k]=(y,t)
        return src[k]
    plan=[p if len(p)==3 else (n,*p) for p in plan]; X=int(0.035*SR); out=np.zeros((0,2)); B=[]; info=[]; beat=0
    for i,(k0,a,b) in enumerate(plan):
        y,t=song(k0)
        ta=t[a] if a is not None else 0; tb=t[b] if b is not None else len(y)/SR
        lead=0.012; s0=int((ta-(lead if a is not None else 0))*SR); s1=int((tb-(lead if b is not None else 0))*SR); seg=y[max(0,s0-(X if i else 0)):s1].copy()
        if i==0 and a is not None: k=int(0.02*SR); seg[:k]*=np.linspace(0,1,k)[:,None]
        at=len(out)/SR; 
        if i: f=np.linspace(0,1,X)[:,None]; out[-X:]=out[-X:]*np.cos(f*np.pi/2)+seg[:X]*np.sin(f*np.pi/2); seg=seg[X:]
        ks=[k for k in range(a or 0,b if b is not None else len(t))]; B+=[round(float(at+t[k]-s0/SR),4) for k in ks]
        info.append({'from':round(START[k0]+ta,3),'to':round(START[k0]+tb,3),'at':round(at,3),'beats':len(ks)}); out=np.vstack([out,seg])
    # what is behind the last sound goes
    m=np.abs(out).max(1); last=np.nonzero(m>0.004)[0][-1]; end=min(len(out),last+int(0.6*SR)); out=out[:end]; k=int(0.4*SR); out[-k:]*=np.linspace(1,0,k)[:,None]
    B=[b for b in B if b<end/SR]; sf.write(f'out/ch{n}.wav',out,SR,subtype='PCM_16'); json.dump({'length_s':round(end/SR,3),'pieces':info,'beats_s':B},open(f'out/ch{n}.json','w'))
    d=np.diff(B); print(n,f'{end/SR//60:.0f}:{end/SR%60:04.1f}','pieces',[(p['from'],p['to'],p['at'],p['beats']) for p in info],'beat gaps at joins',[round(float(d[sum(q['beats'] for q in info[:j+1])-1]),3) for j in range(len(info)-1)],'usual',round(float(np.median(d)),3)); return end/SR
if __name__=='__main__':                # (one chapter alone: python cut.py 4)
    if len(sys.argv)>1: make(int(sys.argv[1]),PLAN[int(sys.argv[1])]); sys.exit()
    tot=126.9+sum(make(n,p) for n,p in PLAN.items()); print('all',f'{tot//60:.0f}:{tot%60:04.1f}')
