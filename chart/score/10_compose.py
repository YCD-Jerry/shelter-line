import json,numpy as np
m=np.array(json.load(open('chart.json'))['audio']['map'],float)
# beat<->seconds, extended before the first mark
s0=(m[1,1]-m[0,1])/(m[1,0]-m[0,0]) if m[1,0]>m[0,0] else .72
if m[0,0]<=0: m=np.vstack([[m[0,0]-8,m[0,1]-8*s0],m])
m=np.vstack([m,[m[-1,0]+16,m[-1,1]+16*(m[-1,1]-m[-2,1])/(m[-1,0]-m[-2,0])]])
B=lambda t:np.interp(t,m[:,1],m[:,0]);T=lambda b:np.interp(b,m[:,0],m[:,1])
S=json.load(open('syll.json'));fv=np.load('flux.npz')['v'];hv=np.percentile(fv,97)
def fluxnear(t):
    a=int((t-.06)*22050/128);return fv[max(0,a):a+int(.12*22050/128)].max()/hv
# 1. voice: aligned time minus the model's own delay (0.08 s, measured against the beat)
vo=[];weak=0
for t,p,c,_,sec in S:
    x=t-.08
    ok=c>.3 or fluxnear(x)>.6
    if not ok: weak+=1;continue
    b=B(x);q=round(b*4)/4;g=T(q);snap=abs(g-x)<.06
    vo.append([float(g if snap else x),float(q),c,snap])
vo.sort();v2=[]
for z in vo:
    if v2 and z[0]-v2[-1][0]<.1:
        if z[2]>v2[-1][2]:v2[-1]=z
        continue
    v2.append(z)
vo=v2;print('voice taps',len(vo),'unsure left out',weak,'on grid',round(np.mean([z[3] for z in vo]),2))
I=json.load(open('inst.json'));D=json.load(open('drums.json'))
# grid slots with evidence
ev={}
def add(t,k,w,tol=.055):
    q=round(float(B(t))*4)/4
    if abs(T(q)-t)<tol:
        e=ev.setdefault(q,{});
        if w>e.get(k,(0,))[0]:e[k]=(w,t)
for z in vo:add(z[0],'v',1.0,.09)
for t,s in I:add(t,'i',min(1.5,s))
for t,s in D['snare']:add(t,'s',min(1.2,s))
for t,s in D['kick']:add(t,'k',min(1.2,s))
vb=np.array(sorted(q for q,e in ev.items() if 'v' in e));
def score(q):
    e=ev.get(q,{});g=lambda k:e.get(k,(0,))[0]
    sung=len(vb) and np.min(abs(vb-q))<=.75
    met=.12 if q%1==0 else .06 if q%.5==0 else -.1
    d=max(g('s'),.7*g('k'))
    if sung: return (1.0 if g('v') else -.55+.25*g('i')+.25*d)+met
    return .62*g('i')+.38*d+met-(.28 if q<32 else .42)
Q=np.arange(np.floor(B(.05)*4)/4,B(124.6),.25)
# best chain: 16th gaps cost, long 16th runs cost more
NEG=-1e9;st={(None,0):(0,[])}
for q in Q:
    n={}
    def put(k,v,p):
        if k not in n or v>n[k][0]:n[k]=(v,p)
    s=score(q)
    for (last,run),(v,p) in st.items():
        put((last,run),v,p)
        d=9 if last is None else q-last
        if d==.25:
            if run<2:put((q,run+1),v+s-[.28,.45][run],p+[q])
        else: put((q,0),v+s,p+[q])
    mx=max(v for v,_ in n.values());st={k:z for k,z in n.items() if z[0]>mx-6}
v,path=max(st.values(),key=lambda z:z[0])
full=[];src=[]
for q in path:
    e=ev.get(q,{});k='v' if 'v' in e else 'i' if 'i' in e and e['i'][0]>=.5 else 's'
    ts=[e[x][1] for x in e];g=float(T(q));t=g
    if q<72 and ts: # free tempo: follow what is really played there
        t=float(np.median([z for z in ts]+([g] if 'v' not in e else [g])))
    full.append(round(t,3));src.append({'v':0,'i':1,'s':2}[k])
gp=np.diff(full);print('full',len(full),'from voice/inst/drum',[src.count(i) for i in range(3)],'min gap',gp.min().round(3),'gaps<.2:',int((gp<.2).sum()),'max',gp.max().round(2))
for a,z in((0,23.3),(23.3,39),(39,51.3),(51.3,62.2),(62.2,84),(84,89.2),(89.2,108.8),(108.8,114),(114,125)):
    f=np.array(full);n=((f>=a)&(f<z)).sum();print(f'{a}-{z}: taps {n} ({n/(z-a):.1f}/s) voice {sum(a<=q[0]<z for q in vo)}')
nv=sum(1 for q in vb if q in path);print('sung landings kept',nv,'of',len(vb))
inst=[t for t,s in I if s>=.45];i2=[]
for t in inst:
    q=round(float(B(t))*4)/4;g=float(T(q));t=g if q>=72 and abs(g-t)<.05 else t
    if i2 and t-i2[-1]<.1:continue
    i2.append(round(t,3))
print('inst taps',len(i2))
json.dump(dict(voice=[round(z[0],3) for z in vo],inst=i2,full=full,src=src,beats=[float(q) for q in path]),open('score_taps.json','w'))
