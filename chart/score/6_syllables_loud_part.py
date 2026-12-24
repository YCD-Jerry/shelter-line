import json,re,torch,torchaudio,numpy as np,subprocess,sys
sys.path.insert(0,'../venv/lib/python3.12/site-packages')
import pykakasi
W=json.load(open('whisper_private.json'))
torch.set_num_threads(4)
from torchaudio.pipelines import MMS_FA as B
import os;os.makedirs('hub/hub/checkpoints',exist_ok=True)
sd='hub/hub/checkpoints/model.pt'
if not os.path.exists(sd):os.link('mms.pt',sd)
os.environ['TORCH_HOME']='hub'
M=B.get_model(with_star=False);D=B.get_dict(star=None)
raw=subprocess.check_output(['ffmpeg','-v','error','-i','st/vocals.wav','-ac','1','-ar','16000','-f','f32le','-']);Y=torch.tensor(np.frombuffer(raw,'<f4').copy())
K=pykakasi.kakasi()
R=dict(zip('アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲンガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポヴ',
 'a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa o n ga gi gu ge go za ji zu ze zo da ji zu de do ba bi bu be bo pa pi pu pe po vu'.split()))
def morae(t):
    k=''.join(x['kana'] for x in K.convert(t));o=[]
    for c in k:
        if c in 'ャュョァィゥェォ' and o:
            b=o[-1];v={'ャ':'a','ュ':'u','ョ':'o','ァ':'a','ィ':'i','ゥ':'u','ェ':'e','ォ':'o'}[c]
            o[-1]=(b[:-1] if b[:-1] else b)+('y' if c in 'ャュョ' and b[:-1] not in('sh','ch','j') else '')+v
        elif c in R:o.append(R[c])
        elif c=='ー' and o:o.append(o[-1][-1])
        # small tsu: a rest, no landing of its own
    return o

def run(t,a,b):
    m=morae(t);tok=[[D[c] for c in x if c in D] for x in m]
    if len(m)<2:return None
    x=Y[int(a*16000):int(b*16000)][None]
    with torch.inference_mode(): e,_=M(x);e=torch.log_softmax(e,-1)
    fl=torch.tensor([[t for g in tok for t in g]],dtype=torch.int32)
    try: al,sc=torchaudio.functional.forced_align(e.float(),fl,blank=0)
    except Exception: return None
    sp=torchaudio.functional.merge_tokens(al[0],sc[0].exp());f=x.shape[1]/e.shape[1]/16000;i=0;r=[]
    for g,t in zip(m,tok):
        q=sp[i:i+len(t)];i+=len(t);r.append([round(a+q[0].start*f,3),round(a+q[-1].start*f,3),round(float(np.mean([z.score for z in q])),2),g[-1] if g!='n' else 'n'])
    return r
L=json.load(open('whD_large-v3.json'));tb=W['Dvoc']+W['Dmix'];best=[]
P=[(88.6,93.4),(92.9,99.1),(98.4,104.5),(104.2,109.2),(109.9,114.9),(115.2,118.0),(88.6,99.1),(98.4,109.2)]
for a,b in P:
    c=[(k,''.join(g['t'] for g in v)) for k,v in L.items() if k.startswith(f'{a}|{b}|')]
    for g in ('Dvoc','Dmix'): c.append((g,''.join(s['t'] for s in W[g] if s['a']>=a-.7 and s['b']<=b+.7)))
    rs=[]
    for k,t in c:
        r=run(t,a,b)
        if r: q=np.array([z[2] for z in r]);rs.append((float(q.mean()),k,len(r),int((q>.3).sum()),r))
    rs.sort(key=lambda z:-z[0]);print(a,b,[(k.split('|')[-2:] if '|' in k else k,n,g,round(m,2)) for m,k,n,g,_ in rs]);
    best.append((a,b,rs[0][0],rs[0][4]))
json.dump(best,open('morae_D.json','w'))
