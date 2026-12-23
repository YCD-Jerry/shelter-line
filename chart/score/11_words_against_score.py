import json,numpy as np
N=json.load(open('score_notes.json'));S=json.load(open('syll.json'))
m=np.array(json.load(open('chart.json'))['audio']['map'],float);B=lambda t:np.interp(t,m[:,1],m[:,0]);T=lambda b:np.interp(b,m[:,0],m[:,1])
at={}
for a,p,b in N: at.setdefault((a-12)/2,[]).append(int(p))
F=np.load('f0.npz')['f0'];mid=69+12*np.log2(F/440)
fv=np.load('flux.npz')['v'];hv=np.percentile(fv,97)
def pit(x):
    a=int((x+.03)*22050/256);w=mid[a:a+int(.13*22050/256)];w=w[~np.isnan(w)];return float(np.median(w)) if len(w)>2 else None
L=[]
for t,pv,c,v,sec in S:
    x=t-.08;q=round(float(B(x))*4)/4;p=pit(x);n=at.get(q,[]);
    hit=max(n)>=62 if n else False
    low=bool(p and any(abs((k-p)%12)<1.1 or abs((k-p)%12)>10.9 for k in n if k>=58))
    a=int((x-.05)*22050/128);L.append(dict(q=q,c=c,v=v,p=p and round(p,1),hit=hit,low=low,off=round((float(B(x))-q)*680),att=round(float(fv[max(a,0):a+22].max()/hv),2),sec=sec))
json.dump(L,open('L.json','w'))
print('sung pitch class = score pitch class at the hits:',round(np.mean([any(min((k-l['p'])%12,(l['p']-k)%12)<1.1 for k in [max(at[l['q']])]) for l in L if l['hit'] and l['p']]),2))
for sec in('A','B','C','D'):
    z=[l for l in L if l['sec'][0]==sec]
    if not z: print(sec,'none');continue
    e=[l for l in z if not l['hit']]
    print(sec,len(z),'hit',sum(l['hit'] for l in z),'low-hit',sum(l['low'] for l in e))
    print('   ',[(l['q'],l['c'],l['v'],l['p'],'LOW' if l['low'] else '',l['att'],at.get(l['q'],'')) for l in e])
lo=[l['q'] for l in L];print('q range',lo[0],lo[-1])
print('score b120-164 melody',[(k,max(v)) for k,v in sorted(at.items()) if 118<=k<=164.1 and max(v)>=62])
print('voice from 118',[(l['q'],l['p'],l['c']) for l in L if l['q']>=118])
