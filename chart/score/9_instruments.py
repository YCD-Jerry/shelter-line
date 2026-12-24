import json,numpy as np,scipy.signal as ss
sr=22050;H=128
m=np.array(json.load(open('chart.json'))['audio']['map'],float);B=lambda t:np.interp(t,m[:,1],m[:,0])
F=np.load('flux.npz')['o'];f=F/np.percentile(F,99)
loc=ss.medfilt(f[::8],87).repeat(8)[:len(f)];loc=np.pad(loc,(0,len(f)-len(loc)),'edge')
pk,_=ss.find_peaks(f-loc,height=.12,distance=int(.09*sr/H),prominence=.1);T=pk*H/sr;V=f[pk]
S=json.load(open('syll.json'));sy=np.array([z[0]-.08 for z in S]);sc=np.array([z[2] for z in S])
D=json.load(open('drums.json'));K=np.array([a for a,s in D['kick'] if s>.4]);SN=np.array([a for a,s in D['snare'] if s>.4])
def lock(t,a,z,w=None):
    q=(t>=a)&(t<z);
    if q.sum()<4:return '-'
    out=[]
    for g in(1,2,4,3):
        c=(np.exp(2j*np.pi*B(t[q])*g)).mean();out.append(f'{abs(c):.2f}@{np.angle(c)/2/np.pi/g*680:+.0f}')
    return f'n{q.sum()} '+' '.join(out)
print('columns: whole half quarter third (strength@offset ms)')
for a,z in((0,6),(6,12),(12,18),(18,23.3),(23.3,39),(39,51),(51,62),(62,84),(84,89.2),(89.2,104),(104,114),(114,124),(124,128)):
    print(a,z,'inst',lock(T,a,z),'| voice',lock(sy[sc>.3],a,z),'| snare',lock(SN,a,z))
N=json.load(open('n_other.json'))
# loudest top line in the places nobody sings
for a,z in((0,23.4),(51.3,62.2),(83.9,89.2),(108.5,110.8),(113,127.7)):
    r=[]
    for t,v in zip(T,V):
        if a<=t<z:
            h=[n for n in N if abs(n[0]-t)<.05];r.append(f"{B(t):.2f}:{v:.1f}"+(f"/{max(h,key=lambda n:n[3]+.006*n[2])[2]:.0f}" if h else ''))
    print('\n',a,z,len(r),' '.join(r))
json.dump([[round(float(t),3),round(float(v),2)] for t,v in zip(T,V)],open('inst.json','w'))
