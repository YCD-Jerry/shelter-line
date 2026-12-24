import json,numpy as np
L=json.load(open('L.json'));N=json.load(open('score_notes.json'))
W=json.load(open('morae.json'));D=json.load(open('morae_D.json'))
pure={};[pure.__setitem__(z[1],abs(z[0]-z[1])<1e-6) for r in list(W.values())+[x[3] for x in D] for z in r]
S=json.load(open('syll.json'))
for l,s in zip(L,S): l['pure']=pure.get(s[0],None);l['t']=s[0]-.08
json.dump(L,open('L.json','w'))
m=np.array(json.load(open('chart.json'))['audio']['map'],float);T=lambda b:np.interp(b,m[:,0],m[:,1])
fv=np.load('flux.npz')['v'];hv=np.percentile(fv,97);F=np.load('f0.npz')['f0'];mid=69+12*np.log2(F/440)
def att(t): a=int((t-.05)*22050/128);return round(float(fv[max(a,0):a+18].max()/hv),2)
def pit(x):
    a=int((x+.03)*22050/256);w=mid[a:a+20];w=w[~np.isnan(w)];return round(float(np.median(w)),1) if len(w)>2 else None
for i,l in enumerate(L):
    if not l['hit'] and not l['low']:
        nb=lambda j:(L[j]['q'],L[j]['v'],L[j]['c'],'S' if L[j]['hit'] else '-') if 0<=j<len(L) else None
        print(l['q'],l['v'],'vowel-only' if l['pure'] else 'consonant',l['c'],'att',l['att'],'| prev',nb(i-1),'next',nb(i+1))
at={}
for a,p,b in N: at.setdefault((a-12)/2,[]).append((int(p),(b-a)/2))
V={l['q'] for l in L}
print('score notes in sung stretches with no syllable:')
for a,z in((32,34.5),(39.5,71),(88,120),(128,155.75),(157,163.75)):
    print([(q,[k for k in n if k[0]>=60],att(T(q)),pit(T(q))) for q,n in sorted(at.items()) if a<=q<=z and q not in V and max(k[0] for k in n)>=62])
