import json,numpy as np
L=json.load(open('L.json'));N=json.load(open('score_notes.json'));I=json.load(open('inst.json'));D=json.load(open('drums.json'))
m=np.array(json.load(open('chart.json'))['audio']['map'],float);k=(m[-1,1]-m[-2,1])/(m[-1,0]-m[-2,0])
m=np.vstack([m,[m[-1,0]+16,m[-1,1]+16*k]]);T=lambda b:float(np.interp(b,m[:,0],m[:,1]));B=lambda t:float(np.interp(t,m[:,1],m[:,0]))
at={}
for a,p,b in N: at.setdefault((a-12)/2,[]).append((int(p),b-a))
# --- words: on the score's melody, held vowels taken out
sung={};out=[]
for l in L:
    q=l['q']
    keep=l['hit'] or l['low'] or (not l['pure'] and l['c']>=.4 and l['att']>=1.2) or q in(71.25,71.5)
    if q in(41.75,156.5,161.0): keep=False
    (sung.__setitem__(q,1) if keep else out.append(q))
for q in(41.5,52.25,56.0,56.25,102.0,112.0,131.0,150.0): sung[q]=1   # in the score and heard in the voice, missed by the listening
for q in(56.5,57.0): sung.pop(q,None)
S=sorted(sung);print('words',len(S),'taken out',len(set(out)))
# --- opening: score notes found again in the recording, at the time they are played
intro=[.906,1.64,3.03,3.39,3.74,4.44,4.81,5.15,5.34,5.52,5.68,6.18,6.54,7.06,7.56,8.6,9.73,10.44,10.79,11.15,11.41,11.8,12.37,13.58,14.26,14.64,15.02,15.57,15.89,16.17,16.55,16.81,17.16,17.88,18.27,18.47,19.0,19.66,20.18,20.34,20.51,20.68,20.86,21.03,21.17,21.36,21.48,22.09,22.8]
# --- interlude riff: top note of each group and the first note of the next one
def riff(lo,hi,sh):
    o=[]
    for i in np.arange(lo,hi,.25):
        t=max([p for p,_ in at.get(i,[]) if p>=62],default=0);b=max([p for p,_ in at.get(i-.25,[]) if p>=62],default=0)
        if t==75 or (b==75 and t) or i==lo:o.append(i+sh)
    return o
R=riff(72,79,0)+[79,79.5,80,80.5,81,81.25,82,82.5,83,83.5]+riff(84,87.5,0)
R2=[q+92 for q in R]+[179.75]
mid=[120.5,121,121.5,122,122.5,123,123.5,124,124.5,125,125.5,126,126.5,127,127.5]
brk=[156.25,156.75,157.25,157.75,158,158.25,158.5,159,159.25]
full=[(t,1) for t in intro]+[(T(q),0) for q in S]+[(T(q),1) for q in R+mid+brk+R2]
have=sorted(set(S)|set(R)|set(mid)|set(brk)|set(R2));
ist={};[ist.__setitem__(round(B(t)*4)/4,max(s,ist.get(round(B(t)*4)/4,0))) for t,s in I]
for t,s in D['snare']: q=round(B(t)*4)/4;ist[q]=max(ist.get(q,0),s*.9)
add=[]
for a,b in zip(have,have[1:]):
    if b-a>1:
        x=a
        for q in np.arange(np.ceil((a+.5)*2)/2,b-.49,.5):
            if q-x>=(.5 if q%1==0 else 1) and (q in at or ist.get(q,0)>.7): add.append(q);x=q
full+=[(T(q),1) for q in add];full.sort();f=[]
for t,s in full:
    if f and t-f[-1][0]<.12:
        if s==0:f[-1]=(t,0)
        continue
    f.append((t,s))
t=np.array([x[0] for x in f]);g=np.diff(t);run=mx=1;w=0;runs=[]
for i,d in enumerate(g):
    if d<.2: run+=1
    else: runs.append((run,round(t[i],1)));run=1
print('chart',len(f),'words',sum(1-x[1] for x in f),'inst',sum(x[1] for x in f),'min gap',g.min().round(3),'max gap',g.max().round(2),'longest fast runs',sorted(runs,reverse=True)[:6]);print('filled',add)
for a,z in((0,23.3),(23.3,51.3),(51.3,62.2),(62.2,84),(84,89.2),(89.2,108.8),(108.8,116),(116,126)):print(f'{a}-{z}: {((t>=a)&(t<z)).sum()/(z-a):.1f}/s',end='  ')
att=np.array([x for x,_ in I]+[x for x,s in D['kick']+D['snare']]);ins=np.array([x for x,s in f if s]);r=np.random.default_rng(0);nr=lambda v:np.mean([abs(att-x).min()<.045 for x in v])
print('\ninstrument taps on a real attack',round(nr(ins),2),'by chance',round(np.mean([nr(ins+r.uniform(-.35,.35)) for _ in range(40)]),2))
print('riff',R)
json.dump(dict(words=[round(T(q),3) for q in S],word_beats=S,full=[round(x,3) for x,_ in f],src=[s for _,s in f]),open('final.json','w'))
